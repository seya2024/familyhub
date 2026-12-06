import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { UiService } from '../../core/ui.service';
import { DateInputComponent } from '../../shared/calendar/date-input.component';
import { DateTextComponent } from '../../shared/calendar/date-text.component';

/** Profile settings page (member/admin). Includes avatar upload. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, DateInputComponent, DateTextComponent],
  template: `
  <div class="page-header">
    <div><h2 style="margin:0;font-size:22px">My Profile</h2><p class="meta" style="margin:6px 0 0">Manage your account details and security.</p></div>
  </div>
  <div *ngIf="me && !profileComplete" class="card" style="margin-bottom:18px;padding:14px 16px;border-color:#BFDBFE;background:#EFF6FF">
    <div style="font-weight:700;color:#1D4ED8">Complete Your Profile</div>
    <div class="meta">Add a display name and profile photo so family members can recognize you.</div>
  </div>

  <div class="profile-layout" style="display:grid;grid-template-columns:minmax(260px,30%) minmax(0,70%);gap:18px;align-items:start">
    <!-- Left: profile card -->
    <div class="card" style="margin:0;padding:20px;border-top:4px solid #2F80ED;box-shadow:0 0 0 1px rgba(47,128,237,.08), var(--shadow-sm)">
      <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px">
        <div style="position:relative;width:110px;height:110px">
          <img *ngIf="avatarUrl" [src]="avatarUrl" alt="Avatar" style="width:110px;height:110px;border-radius:28px;object-fit:cover;border:1px solid var(--border);background:#F3F6FA">
          <div *ngIf="!avatarUrl" style="width:110px;height:110px;border-radius:28px;background:linear-gradient(135deg,#E9F1FF,#F4FBFF);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--primary);font-size:30px;font-weight:800">{{initials}}</div>
        </div>
        <div>
          <div style="font-weight:800;font-size:18px;color:#0f172a">{{displayName || me?.profile?.displayName || 'User'}}</div>
          <div class="meta" style="margin-top:4px">{{me?.email}}</div>
          <div class="meta" style="margin-top:2px">{{me?.phone || 'No phone'}}</div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
          <span class="pill">{{ageLabel()}}</span>
          <span class="badge green"><span class="dot"></span>{{me?.status || 'active'}}</span>
        </div>
      </div>
      <div style="margin-top:16px;border-top:1px solid #eef2f7;padding-top:14px">
        <div class="meta" style="margin-bottom:10px">Update profile photo</div>
        <div class="stack" style="gap:8px">
          <label class="btn btn-secondary" style="margin:0;cursor:pointer;justify-content:center">📷 Choose Photo<input type="file" accept="image/*" (change)="onAvatarFile($event)" style="display:none"></label>
          <button class="btn btn-primary" (click)="uploadAvatar()" [disabled]="!avatarFile || uploading">{{uploading ? '⏳ Uploading...' : '⬆️ Upload Photo'}}</button>
          <div class="meta" *ngIf="avatarFile" style="word-break:break-word">{{avatarFile.name}}</div>
        </div>
      </div>
    </div>

    <!-- Right: tabs -->
    <div class="card" style="margin:0;padding:18px">
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px;border-bottom:1px solid #eef2f7;padding-bottom:12px">
        <button class="btn" [class.btn-primary]="tab==='account'" [class.btn-secondary]="tab!=='account'" (click)="tab='account'" style="border-radius:10px;padding:8px 14px;font-size:13px">👤 Account Information</button>
        <button class="btn" [class.btn-primary]="tab==='password'" [class.btn-secondary]="tab!=='password'" (click)="tab='password'" style="border-radius:10px;padding:8px 14px;font-size:13px">🔒 Change Password</button>
        <button class="btn" [class.btn-primary]="tab==='security'" [class.btn-secondary]="tab!=='security'" (click)="tab='security'" style="border-radius:10px;padding:8px 14px;font-size:13px">🛡️ Session & Security</button>
        <button class="btn" [class.btn-primary]="tab==='family'" [class.btn-secondary]="tab!=='family'" (click)="tab='family'; loadFamilies()" style="border-radius:10px;padding:8px 14px;font-size:13px">👨‍👩‍👧 Family</button>
      </div>

      <div *ngIf="tab==='account'">
        <div class="panel-head" style="margin-bottom:14px"><div><h3 style="margin:0 0 4px;font-size:16px">Account Information</h3><div class="meta">Your personal details used across the platform.</div></div></div>
        <div class="stack" *ngIf="me">
          <div class="field"><label class="label">Email Address</label><input class="input" [value]="me.email" disabled></div>
          <div class="field"><label class="label">Display Name</label><input class="input" [(ngModel)]="displayName" placeholder="Your name"></div>
          <div class="field"><label class="label">Phone Number</label><input class="input" [(ngModel)]="phone" placeholder="+251..." type="tel"></div>
          <div class="field"><label class="label">Date Of Birth</label><app-date-input [value]="dateOfBirth" (valueChange)="dateOfBirth = $any($event)"></app-date-input></div>
          <div class="field"><label class="label">Gender</label><select class="input" [(ngModel)]="gender"><option value="">Select gender (optional)</option><option value="Male">Male</option><option value="Female">Female</option></select></div>
          <div class="field"><label class="label">Address</label><input class="input" [(ngModel)]="address" placeholder="Your address"></div>
          <div class="field"><label class="label">Bio</label><textarea class="input" rows="4" [(ngModel)]="bio" placeholder="A short note about you"></textarea></div>
          <div class="row"><button class="btn btn-primary" (click)="save()">💾 Save Changes</button><span class="badge green" *ngIf="saved"><span class="dot"></span>Saved</span></div>
        </div>
        <div *ngIf="!me" class="empty">Sign in to view your profile.</div>
      </div>

      <div *ngIf="tab==='password'">
        <div class="panel-head" style="margin-bottom:14px"><div><h3 style="margin:0 0 4px;font-size:16px">Change Password</h3><div class="meta">Update your password to keep your account secure.</div></div></div>
        <div class="stack">
          <div class="field"><label class="label">Current Password</label>
            <div style="position:relative"><input class="input" [(ngModel)]="currentPassword" [type]="showCurrentPassword ? 'text' : 'password'" placeholder="Enter current password" style="padding-right:44px"><button type="button" (click)="showCurrentPassword=!showCurrentPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showCurrentPassword ? 'Hide' : 'Show'}}</button></div>
          </div>
          <div class="field"><label class="label">New Password</label>
            <div style="position:relative"><input class="input" [(ngModel)]="newPassword" [type]="showNewPassword ? 'text' : 'password'" placeholder="Minimum 6 characters" style="padding-right:44px"><button type="button" (click)="showNewPassword=!showNewPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showNewPassword ? 'Hide' : 'Show'}}</button></div>
          </div>
          <div class="field"><label class="label">Confirm New Password</label>
            <div style="position:relative"><input class="input" [(ngModel)]="confirmNewPassword" [type]="showConfirmNewPassword ? 'text' : 'password'" placeholder="Re-enter new password" style="padding-right:44px"><button type="button" (click)="showConfirmNewPassword=!showConfirmNewPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showConfirmNewPassword ? 'Hide' : 'Show'}}</button></div>
          </div>
          <div class="row"><button class="btn btn-primary" (click)="changePassword()" [disabled]="changingPassword">{{changingPassword ? '⏳ Updating...' : '🔑 Update Password'}}</button></div>
        </div>
      </div>

      <div *ngIf="tab==='security'">
        <div class="panel-head" style="margin-bottom:14px"><div><h3 style="margin:0 0 4px;font-size:16px">Session & Security</h3><div class="meta">Account access and platform role.</div></div></div>
        <div class="list">
          <div class="list-item"><div><div style="font-weight:600">Role</div><div class="meta">Platform access level</div></div><span class="pill">{{me?.role || 'user'}}</span></div>
          <div class="list-item"><div><div style="font-weight:600">Account Status</div><div class="meta">Current account state</div></div><span class="badge green"><span class="dot"></span>{{me?.status || 'active'}}</span></div>
          <div class="list-item"><div><div style="font-weight:600">Authentication</div><div class="meta">Protected by JWT + refresh session</div></div><span class="badge blue">Secure</span></div>
        </div>
      </div>

      <div *ngIf="tab==='family'">
        <div class="panel-head" style="margin-bottom:14px"><div><h3 style="margin:0 0 4px;font-size:16px">My Family Spaces</h3><div class="meta">Family spaces you belong to.</div></div><span class="pill">{{families.length}} total</span></div>
        <div class="table-wrap" *ngIf="families.length; else noFamilies">
          <table>
            <thead><tr><th>Family Name</th><th>Status</th><th>Created</th></tr></thead>
            <tbody>
              <tr *ngFor="let f of families">
                <td><div style="font-weight:600">{{f.family?.name || f.name || 'Family'}}</div><div class="meta">{{f.family?.description || f.description || ''}}</div></td>
                <td><span class="badge" [class.green]="(f.family?.status||f.status||'active')==='active'" [class.amber]="(f.family?.status||f.status||'active')!=='active'"><span class="dot"></span>{{f.family?.status || f.status || 'active'}}</span></td>
                <td class="meta">{{(f.family?.createdAt || f.createdAt) | date:'mediumDate'}}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noFamilies><div class="empty">No family spaces found.</div></ng-template>

        <div class="panel-head" style="margin:18px 0 14px"><div><h3 style="margin:0 0 4px;font-size:16px">Family Members</h3><div class="meta">Members from your family spaces.</div></div><span class="pill">{{familyMembers.length}} total</span></div>
        <div class="table-wrap" *ngIf="familyMembers.length; else noMembers">
          <table>
            <thead><tr><th>SN</th><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Date Of Birth</th><th>Age</th><th>Gender</th><th>Joined Date</th></tr></thead>
            <tbody>
              <tr *ngFor="let m of familyMembers; let i = index">
                <td class="meta">{{i+1}}</td>
                <td><div style="font-weight:600">{{m?.user?.profile?.displayName || m?.user?.email || 'Member'}}</div><div class="meta">{{m.familyName}}</div></td>
                <td class="meta">{{m?.user?.email || '-'}}</td>
                <td class="meta">{{m?.user?.phone || '-'}}</td>
                <td class="meta">{{m?.user?.profile?.address || '-'}}</td>
                <td class="meta"><app-date-text [value]="m?.user?.profile?.dateOfBirth"></app-date-text></td>
                <td class="meta">{{(m?.user?.profile?.gender==='male'?'Male':m?.user?.profile?.gender==='female'?'Female':m?.user?.profile?.gender) || '-'}}</td>
                <td class="meta"><app-date-text [value]="m?.joinedAt || m?.createdAt"></app-date-text></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noMembers><div class="empty">No family members found.</div></ng-template>
      </div>
    </div>
  </div>`
})
export class ProfilePage implements OnInit {
  me: any; displayName = ''; bio = ''; phone=''; dateOfBirth=''; address=''; gender=''; saved = false;
  avatarFile: File | null = null; uploading = false; avatarUrl: string | null = null;
  currentPassword=''; newPassword=''; confirmNewPassword=''; changingPassword=false;
  showCurrentPassword=false; showNewPassword=false; showConfirmNewPassword=false;
  tab: 'account'|'password'|'security'|'family' = 'account';
  families: any[] = [];
  familyMembers: any[] = [];
  constructor(private api: ApiService, private auth: AuthService, private ui: UiService) {}
  ngOnInit() { this.load(); }
  loadFamilies() {
    this.api.get<any[]>('/api/v1/families').subscribe({ next: (r) => {
      this.families = r || [];
      const rows: any[] = [];
      let pending = this.families.length;
      if (!pending) { this.familyMembers = []; return; }
      for (const f of this.families) {
        const familyId = f?.family?.id || f?.id;
        const familyName = f?.family?.name || f?.name || 'Family';
        if (!familyId) { pending--; if (!pending) this.familyMembers = rows; continue; }
        this.api.get<any[]>(`/api/v1/families/${familyId}/members`).subscribe({
          next: (members) => { for (const m of (members || [])) rows.push({ ...m, familyName }); pending--; if (!pending) this.familyMembers = rows; },
          error: () => { pending--; if (!pending) this.familyMembers = rows; }
        });
      }
    }, error: () => { this.families = []; this.familyMembers = []; } });
  }
  load() {
    this.api.get<any>('/api/v1/users/me').subscribe({ next: (r) => {
      this.me = r; this.displayName = r?.profile?.displayName || ''; this.bio = r?.profile?.bio || ''; this.phone = r?.phone || ''; this.address = r?.profile?.address || ''; const g = r?.profile?.gender || ''; this.gender = g==='male' ? 'Male' : g==='female' ? 'Female' : g; const dob = r?.profile?.dateOfBirth; this.dateOfBirth = dob ? String(dob).slice(0,10) : '';
      const url = r?.profile?.avatarUrl; this.avatarUrl = url ? this.resolveUrl(url) : null;
    }, error: () => {} });
  }
  ageFrom(dob: any): string {
    if (!dob) return '-';
    const d = new Date(dob); if (isNaN(d.getTime())) return '-';
    const now = new Date(); let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? String(age) : '-';
  }
  ageLabel(): string {
    const dob = this.dateOfBirth || this.me?.profile?.dateOfBirth;
    if (!dob) return 'Age not set';
    const d = new Date(dob);
    if (isNaN(d.getTime())) return 'Age not set';
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? age + ' years old' : 'Age not set';
  }
  get initials() { const n = this.displayName || this.me?.email || 'U'; return n.split(' ').filter(Boolean).map((p:string)=>p[0]).slice(0,2).join('').toUpperCase(); }
  get profileComplete(){ return !!(this.displayName && this.displayName.trim() && this.avatarUrl); }
  resolveUrl(url: string) { if (!url) return ''; if (url.startsWith('http')) return url; return url; /* proxied in dev */ }
  onAvatarFile(ev: Event) { const input = ev.target as HTMLInputElement; this.avatarFile = input.files?.[0] || null; }
  async uploadAvatar() {
    if (!this.avatarFile) return;
    this.uploading = true;
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result||'')); r.onerror = () => reject(r.error); r.readAsDataURL(this.avatarFile!); });
      this.api.post<any>('/api/v1/users/me/avatar', { originalName: this.avatarFile.name, mimeType: this.avatarFile.type || 'image/jpeg', dataBase64 }).subscribe({
        next: (r) => { this.uploading = false; this.avatarFile = null; this.avatarUrl = this.resolveUrl(r?.avatarUrl || ''); this.ui.success('Profile photo updated'); this.auth.me().subscribe(); this.load(); },
        error: (e) => { this.uploading = false; this.ui.error('Upload failed', e?.error?.message || 'Could not upload photo.'); }
      });
    } catch { this.uploading = false; this.ui.error('Upload failed', 'Could not read the selected file.'); }
  }
  get maxDob() { const d=new Date(); d.setFullYear(d.getFullYear()-1); return d.toISOString().slice(0,10); }
  get minDob() { const d=new Date(); d.setFullYear(d.getFullYear()-100); return d.toISOString().slice(0,10); }
  save() {
    this.api.patch('/api/v1/users/me', { displayName: this.displayName, bio: this.bio, phone: this.phone, address: this.address, gender: this.gender || undefined, dateOfBirth: this.dateOfBirth || undefined }).subscribe({
      next: () => { this.saved = true; this.auth.me().subscribe(); this.ui.success('Profile saved'); setTimeout(() => (this.saved = false), 1500); this.load(); },
      error: (e) => this.ui.error('Save failed', e?.error?.message || 'Could not save profile.')
    });
  }

  /** Changes the signed-in user's password. */
  changePassword() {
    if (!this.currentPassword || !this.newPassword) { this.ui.warn('Missing details', 'Please fill in all password fields.'); return; }
    if (this.newPassword.length < 6) { this.ui.warn('Password too short', 'New password must be at least 6 characters.'); return; }
    if (this.newPassword !== this.confirmNewPassword) { this.ui.warn('Mismatch', 'New password and confirm password do not match.'); return; }
    this.changingPassword = true;
    this.api.post('/api/v1/auth/change-password', { currentPassword: this.currentPassword, newPassword: this.newPassword }).subscribe({
      next: () => { this.changingPassword = false; this.currentPassword=''; this.newPassword=''; this.confirmNewPassword=''; this.ui.success('Password updated', 'Your password was changed successfully.'); },
      error: (e) => { this.changingPassword = false; this.ui.error('Password change failed', e?.error?.message || 'Could not change password.'); }
    });
  }
}
