export interface Policy {
  id: string;
  accountId: string;
  policyNo: string;
  lob: string;
  premium: number;
  originalPremium: number;
  rateChange: number;
  lossRatio: number | null;
  insuredValue: number;
  effective: string;
  expiration: string;
  status: string;
  expiringTech: number;
  renewalToTech: number;
  renewalTech: number;
}

export type PolicyInput = Omit<Policy, 'id' | 'accountId'>;

export interface AccountMessage {
  id: string;
  title: string;
  author: string;
  date: string;
  body: string;
  badge?: string;
  attachments: { name: string; url: string }[];
  replies?: { author: string; body: string; date: string }[];
}

export interface Recommendation {
  id: string;
  title: string;
  body: string;
  applied: boolean;
}

export interface Factor {
  label: string;
  value: number;
}

export interface AccountDetail {
  id: string;
  name: string;
  address: string;
  accountNumber: string;
  broker: string;
  underwriter: string;
  renewalDate: string;
  status: string;
  compliance: string[];
  attention: { title: string; description: string; action: string }[];
  metrics: {
    lossRatio: number;
    lossRatioTarget: number;
    premiumGrowth: number;
    annualPremium: number;
    annualPremiumTarget: number;
    exposure: Factor[];
  };
  winnability: {
    score: number;
    history: number[];
    marketAverage: number;
    topCompetitor: number;
    increasing: Factor[];
    decreasing: Factor[];
    recommendations: Recommendation[];
  };
  propertyPremium?: number;
  policySummaries: { lob: string; premium: number; effective: string }[];
  policies: Policy[];
  communications: AccountMessage[];
}
