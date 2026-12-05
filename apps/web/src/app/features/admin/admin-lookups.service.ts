import { Injectable } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { LookupResponse, SubscriptionPlan } from './admin.models';

@Injectable({ providedIn: 'root' })
export class AdminLookupsService {
  constructor(private api: ApiService) {}

  getSubscriptionPlans() {
    return this.api.get<LookupResponse<SubscriptionPlan>>('/api/v1/lookups/subscription-plans');
  }
  saveSubscriptionPlans(items: SubscriptionPlan[]) {
    return this.api.put<LookupResponse<SubscriptionPlan>>('/api/v1/lookups/subscription-plans', { items });
  }
  getRelationships() {
    return this.api.get<LookupResponse<string>>('/api/v1/lookups/relationships');
  }
  saveRelationships(items: string[]) {
    return this.api.put<LookupResponse<string>>('/api/v1/lookups/relationships', { items });
  }
}
