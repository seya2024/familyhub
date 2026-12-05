import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { UiService } from '../../core/ui.service';
import { DateInputComponent } from '../../shared/calendar/date-input.component';

/** Profile settings page (member/admin). Includes avatar upload. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, DateInputComponent],
  template: `
  <div class="page-header">
    <div><h2>My profile</h2><p>Manage your account details and profile photo.</p></div>
  </div>
  <div *ngIf="me && !profileComplete" class="card" style="margin-bottom:18px;padding:14px 16px;border-color:#BFDBFE;background:#EFF6FF">
    <div style="font-weight:700;color:#1D4ED8">Complete your profile</div>
    <div class="meta">Add a display name and profile photo so family members can recognize you.</div>
  </div>
  <div class="grid grid-2">
    <div class="card">
      <div class="panel-head"><div><h3>Profile photo</h3><div class="meta">Upload a photo so family members can recognize you.</div></div></div>
      <div class="row" style="gap:18px;align-items:flex-start;flex-wrap:wrap">
        <div style="position:relative;width:96px;height:96px;flex:0 0 auto">
          <img *ngIf="avatarUrl" [src]="avatarUrl" alt="Avatar" style="width:96px;height:96px;border-radius:24px;object-fit:cover;border:1px solid var(--border);background:#F3F6FA">
          <div *ngIf="!avatarUrl" style="width:96px;height:96px;border-radius:24px;background:linear-gradient(135deg,#E9F1FF,#F4FBFF);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--primary);font-size:28px;font-weight:800">{{initials}}</div>
        </div>
        <div class="stack" style="flex:1;min-width:220px">
          <div class="meta">JPG/PNG recommended. Photo is shown on your profile and member list.</div>
          <div class="row" style="gap:10px;flex-wrap:wrap">
            <label class="btn btn-secondary" style="margin:0;cursor:pointer">📷 Choose photo<input type="file" accept="image/*" (change)="onAvatarFile($event)" style="display:none"></label>
            <button class="btn btn-primary" (click)="uploadAvatar()" [disabled]="!avatarFile || uploading">{{uploading ? '⏳ Uploading...' : '⬆ Upload photo'}}</button>
          </div>
          <div class="meta" *ngIf="avatarFile">Selected: {{avatarFile.name}}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head"><div><h3>Account information</h3><div class="meta">Your personal details used across the platform.</div></div></div>
      <div class="stack" *ngIf="me">
        <div class="field"><label class="label">Email address</label><input class="input" [value]="me.email" disabled></div>
        <div class="field"><label class="label">Display name</label><input class="input" [(ngModel)]="displayName" placeholder="Your name"></div>
        <div class="field"><label class="label">Phone number</label><input class="input" [(ngModel)]="phone" placeholder="+251..." type="tel"></div>
        <div class="field"><label class="label">Date of birth</label><app-date-input [value]="dateOfBirth" (valueChange)="dateOfBirth = $any($event)"></app-date-input></div>
        <div class="field"><label class="label">Address</label><input class="input" [(ngModel)]="address" placeholder="Your address"></div>
        <div class="field"><label class="label">Bio</label><textarea class="input" rows="4" [(ngModel)]="bio" placeholder="A short note about you"></textarea></div>
        <div class="row"><button class="btn btn-primary" (click)="save()">💾 Save changes</button><span class="badge green" *ngIf="saved"><span class="dot"></span>Saved</span></div>
      </div>
      <div *ngIf="!me" class="empty">Sign in to view your profile.</div>
    </div>

    <div class="card">
      <div class="panel-head"><div><h3>Change password</h3><div class="meta">Update your password to keep your account secure.</div></div></div>
      <div class="stack">
        <div class="field"><label class="label">Current password</label>
          <div style="position:relative"><input class="input" [(ngModel)]="currentPassword" [type]="showCurrentPassword ? 'text' : 'password'" placeholder="Enter current password" style="padding-right:44px"><button type="button" (click)="showCurrentPassword=!showCurrentPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showCurrentPassword ? 'Hide' : 'Show'}}</button></div>
        </div>
        <div class="field"><label class="label">New password</label>
          <div style="position:relative"><input class="input" [(ngModel)]="newPassword" [type]="showNewPassword ? 'text' : 'password'" placeholder="Minimum 6 characters" style="padding-right:44px"><button type="button" (click)="showNewPassword=!showNewPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showNewPassword ? 'Hide' : 'Show'}}</button></div>
        </div>
        <div class="field"><label class="label">Confirm new password</label>
          <div style="position:relative"><input class="input" [(ngModel)]="confirmNewPassword" [type]="showConfirmNewPassword ? 'text' : 'password'" placeholder="Re-enter new password" style="padding-right:44px"><button type="button" (click)="showConfirmNewPassword=!showConfirmNewPassword" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px">{{showConfirmNewPassword ? 'Hide' : 'Show'}}</button></div>
        </div>
        <div class="row"><button class="btn btn-primary" (click)="changePassword()" [disabled]="changingPassword">{{changingPassword ? 'Updating...' : 'Update password'}}</button></div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head"><div><h3>Session & security</h3><div class="meta">Account access and platform role.</div></div></div>
      <div class="list">
        <div class="list-item"><div><div style="font-weight:600">Role</div><div class="meta">Platform access level</div></div><span class="pill">{{me?.role || 'user'}}</span></div>
        <div class="list-item"><div><div style="font-weight:600">Account status</div><div class="meta">Current account state</div></div><span class="badge green"><span class="dot"></span>{{me?.status || 'active'}}</span></div>
        <div class="list-item"><div><div style="font-weight:600">Authentication</div><div class="meta">Protected by JWT + refresh session</div></div><span class="badge blue">Secure</span></div>
      </div>
    </div>
  </div>`
})
export class ProfilePage implements OnInit {
  me: any; displayName = ''; bio = ''; phone=''; dateOfBirth=''; address=''; saved = false;
  avatarFile: File | null = null; uploading = false; avatarUrl: string | null = null;
  currentPassword=''; newPassword=''; confirmNewPassword=''; changingPassword=false;
  showCurrentPassword=false; showNewPassword=false; showConfirmNewPassword=false;
  constructor(private api: ApiService, private auth: AuthService, private ui: UiService) {}
  ngOnInit() { this.load(); }
  load() {
    this.api.get<any>('/api/v1/users/me').subscribe({ next: (r) => {
      this.me = r; this.displayName = r?.profile?.displayName || ''; this.bio = r?.profile?.bio || ''; this.phone = r?.phone || ''; this.address = r?.profile?.address || ''; const dob = r?.profile?.dateOfBirth; this.dateOfBirth = dob ? String(dob).slice(0,10) : '';
      const url = r?.profile?.avatarUrl; this.avatarUrl = url ? this.resolveUrl(url) : null;
    }, error: () => {} });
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
    this.api.patch('/api/v1/users/me', { displayName: this.displayName, bio: this.bio, phone: this.phone, address: this.address, dateOfBirth: this.dateOfBirth || undefined }).subscribe({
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
