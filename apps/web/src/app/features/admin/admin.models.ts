export type SubscriptionPlan = {
  code: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  interval: 'month' | 'year';
  isActive: boolean;
  limitsJson: { members: number; storageGb: number };
};

export type LookupResponse<T> = { key: string; items: T[] };
