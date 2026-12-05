import seed from './seed.json' with { type: 'json' };

// Each non-maritime fixture has one primary policy. Its numbers come from its own account.
const portfolios = {
  namex: {
    policyNo: 'NT-40182',
    growth: 8.6,
    target: 39,
    market: 72,
    competitor: 85,
    focus: 'directors and officers coverage',
  },
  alliance: {
    policyNo: 'AH-41027',
    growth: 5.4,
    target: 45,
    market: 64,
    competitor: 81,
    focus: 'clinical risk controls',
  },
  greenfield: {
    policyNo: 'GE-73321',
    growth: 2.8,
    target: 48,
    market: 61,
    competitor: 76,
    focus: 'environmental loss prevention',
  },
  northstar: {
    policyNo: 'NF-28016',
    growth: 6.2,
    target: 43,
    market: 63,
    competitor: 80,
    focus: 'management liability limits',
  },
  quantum: {
    policyNo: 'QT-21409',
    growth: 9.1,
    target: 38,
    market: 69,
    competitor: 83,
    focus: 'product safety controls',
  },
};

function portfolioDetail(account, fixture) {
  const score = account.winnability;
  const reviewed = account.status === 'Active';
  return {
    attention: fixture
      ? [
          {
            title: 'Renewal review',
            description: 'Broker review is due before the renewal date.',
            action: 'Review details',
          },
        ]
      : [],
    status: reviewed ? 'Issue' : 'Review',
    compliance: reviewed
      ? [
          'KYC verification',
          'Required Documentation',
          'Regulatory approval',
          'Financial Verification',
        ]
      : ['KYC verification', 'Required Documentation'],
    metrics: {
      lossRatio: account.lossRatio,
      lossRatioTarget: fixture?.target ?? 0,
      premiumGrowth: fixture?.growth ?? 0,
      annualPremium: account.premium,
      annualPremiumTarget: account.ratedPremium,
      exposure: fixture ? [{ label: account.line, value: 100 }] : [],
    },
    winnability: {
      score,
      history: fixture ? [score - 8, score - 5, score - 6, score - 2, score] : [],
      marketAverage: fixture?.market ?? 0,
      topCompetitor: fixture?.competitor ?? 0,
      increasing: fixture
        ? [
            { label: 'Broker relationship', value: 18 },
            { label: 'Renewal opportunity', value: 12 },
          ]
        : [],
      decreasing: fixture
        ? [
            { label: 'Premium pricing', value: -12 },
            { label: 'Market competition', value: -7 },
          ]
        : [],
      recommendations: fixture
        ? [
            {
              id: 'renewal-review',
              title: 'Arrange a renewal review with ' + account.broker,
              body: 'Review ' + fixture.focus + ' with the broker before renewing the account.',
              applied: false,
            },
          ]
        : [],
    },
    communications: fixture
      ? [
          {
            id: 'coverage-review',
            title: 'Coverage review for ' + account.name,
            author: account.underwriter,
            date: '2025-04-04',
            badge: 'NEW',
            body:
              'Please confirm the latest terms for ' +
              fixture.focus +
              ' before the next broker meeting.',
            files: ['Coverage summary'],
          },
        ]
      : [],
  };
}

export function newAccountDetail(account) {
  return portfolioDetail(account, undefined);
}

function hydrateMessage(message, accountName) {
  const { files, ...fields } = message;
  return {
    ...fields,
    attachments: files.map((name) => {
      const contents = [name, accountName, '', message.title, message.body].join('\n');
      return {
        name: name + '.txt',
        url: 'data:text/plain;charset=utf-8,' + encodeURIComponent(contents),
      };
    }),
    replies: [],
  };
}

function seedDatabase() {
  const { accounts, goals, news, workQueue, policies, maritimeDetail } = structuredClone(seed);
  const details = {};
  for (const account of accounts) {
    const fixture = portfolios[account.id];
    const detail = fixture ? portfolioDetail(account, fixture) : maritimeDetail;
    detail.communications = detail.communications.map((message) =>
      hydrateMessage(message, account.name),
    );
    details[account.id] = detail;
    if (fixture) {
      const effective = account.renewalDate;
      const premium = account.premium;
      policies.push({
        id: account.id + '-primary',
        accountId: account.id,
        policyNo: fixture.policyNo,
        lob: account.line,
        effective,
        expiration: String(Number(effective.slice(0, 4)) + 1) + effective.slice(4),
        status: 'Active',
        expiringTech: Math.round(premium * 0.94),
        originalPremium: Math.round(premium * 0.96),
        renewalToTech: Math.round(premium * 0.98),
        renewalTech: premium,
        premium,
        rateChange: 4.2,
        lossRatio: account.lossRatio,
        insuredValue: premium * 30,
      });
    }
  }
  const lookup = new Map(accounts.map((account) => [account.id, account]));
  const queue = workQueue.map((item) => {
    const account = lookup.get(item.accountId);
    return { ...item, account: account.name, line: item.line ?? account.line };
  });
  return { accounts, goals, news, workQueue: queue, policies, details };
}

export const initialDatabase = seedDatabase();
