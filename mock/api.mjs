import { randomUUID } from 'node:crypto';
import { newAccountDetail } from './data.mjs';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requiredText(value, label, limit = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new ApiError(422, label + ' must contain between 1 and ' + limit + ' characters.');
  }
  return value.trim();
}

function amount(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1e15) {
    throw new ApiError(422, label + ' must be a non-negative number.');
  }
  return value;
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function findById(items, id, label) {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new ApiError(404, label + ' was not found.');
  return item;
}

function wholeNumber(value, fallback, maximum) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, maximum) : fallback;
}

const filterFields = ['status', 'segment', 'line', 'appetite', 'triage'];
const sortFields = new Set([
  'name',
  'segment',
  'line',
  'broker',
  'renewalDate',
  'premium',
  'ratedPremium',
  'lossRatio',
  'appetite',
  'status',
  'triage',
  'winnability',
]);
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

function listAccounts(accounts, params) {
  const query = (params.get('q') ?? '').trim().toLowerCase();
  const filters = filterFields
    .map((field) => [field, (params.get(field) ?? '').trim().toLowerCase()])
    .filter(([, value]) => value && value !== 'all');
  const items = accounts.filter((account) => {
    const matchesText =
      !query ||
      [account.name, account.segment, account.line, account.broker, account.accountNumber].some(
        (value) => String(value).toLowerCase().includes(query),
      );
    return (
      matchesText && filters.every(([key, value]) => String(account[key]).toLowerCase() === value)
    );
  });
  const sort = params.get('sort');
  const direction = params.get('direction') === 'desc' ? -1 : 1;
  if (sortFields.has(sort)) {
    items.sort((left, right) => {
      const a = left[sort];
      const b = right[sort];
      const order =
        typeof a === 'number' && typeof b === 'number'
          ? a - b
          : collator.compare(String(a), String(b));
      return direction * order;
    });
  }
  if (params.get('all') === 'true') return { items, total: items.length };
  const pageSize = wholeNumber(params.get('pageSize'), 4, 100);
  const page = wholeNumber(params.get('page'), 1, Number.MAX_SAFE_INTEGER);
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length };
}

function accountDetail(db, account) {
  const detail = db.details[account.id];
  const policies = db.policies.filter((policy) => policy.accountId === account.id);
  const policySummaries = policies.map(({ lob, premium, effective }) => ({
    lob,
    premium,
    effective,
  }));
  if (detail.propertyPremium) {
    policySummaries.splice(3, 0, {
      lob: 'Property',
      premium: detail.propertyPremium,
      effective: '',
    });
  }
  return { ...account, ...detail, stage: detail.status, policies, policySummaries };
}

function policyIsUnique(db, value, excludeId) {
  const normalized = value.trim().toUpperCase();
  return !db.policies.some(
    (policy) => policy.id !== excludeId && policy.policyNo.toUpperCase() === normalized,
  );
}

function savePolicy(db, account, body, previous) {
  const values = { ...previous, ...body };
  const policyNo = requiredText(values.policyNo, 'Policy number', 60);
  if (!/^[\w-]+$/u.test(policyNo))
    throw new ApiError(422, 'Use letters, numbers, underscores, or hyphens in the policy number.');
  if (!policyIsUnique(db, policyNo, previous?.id))
    throw new ApiError(409, 'This policy number is already in use.');
  const lob = requiredText(values.lob, 'Line of business');
  const premium = amount(values.premium, 'Premium');
  if (premium <= 0) throw new ApiError(422, 'Premium must be greater than zero.');
  const status = requiredText(values.status ?? 'Active', 'Status', 32);
  const effective = values.effective ?? '';
  const expiration = values.expiration ?? '';
  const pendingDates = status.toLowerCase() === 'pending' && effective === '' && expiration === '';
  if (
    !pendingDates &&
    (!validDate(effective) || !validDate(expiration) || expiration <= effective)
  ) {
    throw new ApiError(422, 'Enter valid dates with expiration after the effective date.');
  }
  const policy = {
    id: previous?.id ?? randomUUID(),
    accountId: account.id,
    policyNo,
    lob,
    premium,
    status,
    effective,
    expiration,
  };
  for (const key of [
    'originalPremium',
    'expiringTech',
    'renewalToTech',
    'renewalTech',
    'insuredValue',
  ]) {
    policy[key] = amount(values[key] ?? 0, key);
  }
  policy.lossRatio = values.lossRatio == null ? null : amount(values.lossRatio, 'Loss ratio');
  policy.rateChange =
    policy.originalPremium > 0 ? Math.round((premium / policy.originalPremium - 1) * 1000) / 10 : 0;
  // The reference Dashboard excludes Maritime's supplemental umbrella premium.
  if (previous?.supplemental !== true) account.premium += premium - (previous?.premium ?? 0);
  if (previous) Object.assign(previous, policy);
  else db.policies.push(policy);
  return policy;
}

function createAccount(db, body) {
  const name = requiredText(body.name, 'Account name');
  const segment = requiredText(body.segment, 'Account type');
  const line = requiredText(body.line, 'Line of business');
  const broker = requiredText(body.broker, 'Broker');
  if (db.accounts.some((account) => collator.compare(account.name, name) === 0))
    throw new ApiError(409, 'An account with this name already exists.');
  const renewalDate = body.renewalDate ?? '';
  if (renewalDate && !validDate(renewalDate))
    throw new ApiError(422, 'Enter a valid renewal date.');
  const id = randomUUID();
  const account = {
    id,
    name,
    segment,
    line,
    broker,
    renewalDate,
    accountNumber: 'NEW-' + id.slice(0, 8).toUpperCase(),
    address: body.address ? requiredText(body.address, 'Address', 300) : '',
    underwriter: 'Arthur Roberts',
    premium: amount(body.premium ?? 0, 'Premium'),
    ratedPremium: amount(body.ratedPremium ?? 0, 'Rated premium'),
    lossRatio: 0,
    appetite: requiredText(body.appetite ?? 'Medium', 'Appetite', 32),
    status: requiredText(body.status ?? 'Under review', 'Status', 32),
    triage: 0,
    winnability: 0,
  };
  db.accounts.unshift(account);
  db.details[id] = newAccountDetail(account);
  return account;
}

function readAttachment(value) {
  if (typeof value !== 'object' || value === null)
    throw new ApiError(422, 'Choose a valid attachment.');
  const name = requiredText(value.name, 'File name', 180);
  const contentType = requiredText(
    value.contentType || 'application/octet-stream',
    'File type',
    100,
  );
  const match =
    typeof value.content === 'string' &&
    /^data:[^,;]*;base64,([A-Za-z0-9+/]*={0,2})$/.exec(value.content);
  if (!match || Buffer.from(match[1], 'base64').length > 65536)
    throw new ApiError(422, 'Choose a file up to 64 KiB.');
  return { name, contentType, content: 'data:application/octet-stream;base64,' + match[1] };
}

function createWork(db, body) {
  const account = findById(db.accounts, body.accountId, 'Account');
  const item = {
    id: randomUUID(),
    accountId: account.id,
    account: account.name,
    line: account.line,
    type: requiredText(body.type, 'Task type'),
    status: 'New',
    originator: 'Me',
    created: new Date().toISOString().slice(0, 10),
    tab: 'assigned',
  };
  if (body.details) item.details = requiredText(body.details, 'Details', 5000);
  if (body.attachment) item.attachment = readAttachment(body.attachment);
  db.workQueue.unshift(item);
  return item;
}

export function readApi(db, path, params) {
  if (path === 'session')
    return {
      ready: true,
      openTasks: db.workQueue.filter((item) => item.tab === 'assigned').length,
    };
  if (path === 'dashboard') return { workQueue: db.workQueue, goals: db.goals, news: db.news };
  if (path === 'accounts') return listAccounts(db.accounts, params);
  if (path === 'policies/check-unique') {
    const value = requiredText(params.get('policyNo'), 'Policy number', 60);
    return { unique: policyIsUnique(db, value, params.get('excludeId')) };
  }
  const match = /^accounts\/([^/]+)\/detail$/.exec(path);
  if (match) return accountDetail(db, findById(db.accounts, match[1], 'Account'));
  throw new ApiError(404, 'This API endpoint was not found.');
}

export function writeApi(db, method, path, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new ApiError(400, 'Send a JSON object with the request.');
  if (method === 'POST' && path === 'accounts') return createAccount(db, body);
  if (method === 'POST' && path === 'workQueue') return createWork(db, body);
  const [resource, accountId, section, id, action, ...extra] = path.split('/');
  if (resource !== 'accounts' || extra.length)
    throw new ApiError(404, 'This API endpoint was not found.');
  const account = findById(db.accounts, accountId, 'Account');
  if (section === 'policies' && !action) {
    if (method === 'POST' && !id) return savePolicy(db, account, body);
    if (method === 'PATCH' && id) {
      const previous = findById(
        db.policies.filter((policy) => policy.accountId === accountId),
        id,
        'Policy',
      );
      return savePolicy(db, account, body, previous);
    }
  }
  const detail = db.details[accountId];
  if (method === 'PATCH' && section === 'recommendations' && id && !action) {
    const recommendation = findById(detail.winnability.recommendations, id, 'Recommendation');
    if (typeof body.applied !== 'boolean')
      throw new ApiError(422, 'Specify whether to apply this recommendation.');
    recommendation.applied = body.applied;
    return recommendation;
  }
  if (method === 'POST' && section === 'communications' && action === 'replies') {
    const message = findById(detail.communications, id, 'Message');
    message.replies.push({
      body: requiredText(body.body, 'Reply', 5000),
      author: 'Arthur Roberts',
      date: new Date().toISOString(),
    });
    message.badge = 'Responded';
    return message;
  }
  throw new ApiError(404, 'This API endpoint was not found.');
}
