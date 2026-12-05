import { ParamMap } from '@angular/router';

export type QueueTab = 'assigned' | 'review' | 'referrals';
export type QuickAction = 'New Submission' | 'Quote Builder' | 'Risks Models' | 'Documents Upload';
export type DashboardAction = QuickAction | 'New account';

export interface AccountRow {
  id: string;
  name: string;
  segment: string;
  line: string;
  broker: string;
  renewalDate: string;
  premium: number;
  ratedPremium: number;
  lossRatio: number;
  appetite: string;
  status: string;
  triage: number;
  winnability: number;
}

export interface WorkItem {
  id: string;
  originator: string;
  account: string;
  accountId: string;
  line: string;
  type: string;
  status: string;
  created: string;
  tab: QueueTab;
  details?: string;
  attachment?: { name: string; contentType: string; content: string };
}

export interface PortfolioGoal {
  id: string;
  label: string;
  value: number;
  target: number;
  kind: 'loss' | 'retention' | 'business' | 'gwp';
  min?: number;
  max?: number;
}

export interface DashboardData {
  workQueue: WorkItem[];
  goals: PortfolioGoal[];
  news: { id: string; title: string; tone: string }[];
}

export interface Page<T> {
  items: T[];
  total: number;
}

export interface AccountsQuery {
  q: string;
  status: string;
  line: string;
  appetite: string;
  sort: string;
  direction: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface AccountDraft {
  name: string;
  segment: string;
  line: string;
  broker: string;
}

export interface WorkDraft {
  accountId: string;
  type: string;
  details: string;
  attachment?: WorkItem['attachment'];
}

export const DEFAULT_PAGE_SIZE = 4;
export const ACCOUNT_SORTS = [
  { key: 'name', label: 'Account name' },
  { key: 'renewalDate', label: 'Renewal date' },
  { key: 'premium', label: 'Premium' },
  { key: 'lossRatio', label: 'Loss ratio' },
  { key: 'triage', label: 'Triage' },
];

export function readAccountsQuery(params: ParamMap): AccountsQuery {
  const sort = params.get('sort') ?? '';
  const pageSize = Number(params.get('pageSize'));
  const page = Number(params.get('page'));
  return {
    q: params.get('q')?.trim() ?? '',
    status: params.get('status') ?? '',
    line: params.get('line') ?? '',
    appetite: params.get('appetite') ?? '',
    sort: ACCOUNT_SORTS.some(option => option.key === sort) ? sort : '',
    direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: [4, 8, 12, 24].includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
  };
}

export function winnabilityLabel(score: number): string {
  if (score >= 80) return 'Very Strong';
  if (score >= 65) return 'Strong';
  if (score >= 40) return 'Medium';
  return 'Low';
}
