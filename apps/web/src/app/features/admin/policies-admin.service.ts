import { Injectable } from '@angular/core';
import { ApiService } from '../../core/api.service';

@Injectable({ providedIn: 'root' })
export class PoliciesAdminService {
  constructor(private api: ApiService) {}

  listPublic() { return this.api.get<any[]>('/api/v1/policies'); }
  getPublic(code: string) { return this.api.get<any>('/api/v1/policies/' + code); }
  listVersions(code: string) { return this.api.get<any[]>('/api/v1/policies/' + code + '/versions'); }
  myAcceptances() { return this.api.get<any[]>('/api/v1/policies/acceptances/me'); }
  accept(code: string) { return this.api.post('/api/v1/policies/' + code + '/accept', {}); }

  adminList() { return this.api.get<any[]>('/api/v1/admin/policies'); }
  acceptanceReport() { return this.api.get<any[]>('/api/v1/admin/policies/acceptance-report'); }
  createVersion(policyId: string, body: { version: string; content: string; effectiveAt?: string; requiresReacceptance: boolean }) {
    return this.api.post('/api/v1/admin/policies/' + policyId + '/versions', body);
  }
  publish(policyId: string, versionId: string) {
    return this.api.post('/api/v1/admin/policies/' + policyId + '/publish', { versionId });
  }
}
