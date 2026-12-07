import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

type Def = { key:string; category:string; dataType:string; value:any; description?:string; isPublic?:boolean; isEditable?:boolean; requiresRestart?:boolean; };

const DEFAULTS: Def[] = [
  { key:'general.system_name', category:'general', dataType:'string', value:'FamilyHub', isPublic:true },
  { key:'general.default_language', category:'general', dataType:'string', value:'en', isPublic:true },
  { key:'general.supported_languages', category:'general', dataType:'json', value:['en','am','om'], isPublic:true },
  { key:'general.maintenance_mode', category:'general', dataType:'boolean', value:false, isPublic:true },
  { key:'registration.enabled', category:'registration', dataType:'boolean', value:true },
  { key:'registration.require_email_verification', category:'registration', dataType:'boolean', value:false, description:'Enable email confirmation by link after signup.', isPublic:true },
  { key:'registration.require_phone_verification', category:'registration', dataType:'boolean', value:false },
  { key:'registration.minimum_age', category:'registration', dataType:'number', value:13 },
  { key:'registration.terms_acceptance_required', category:'registration', dataType:'boolean', value:true, isPublic:true },
  { key:'auth.email_login_enabled', category:'auth', dataType:'boolean', value:true, isPublic:true },
  { key:'auth.phone_login_enabled', category:'auth', dataType:'boolean', value:true, isPublic:true },
  { key:'auth.min_password_length', category:'auth', dataType:'number', value:10, description:'Minimum password length for registration/password changes.', isPublic:true },
  { key:'auth.google_signin_enabled', category:'auth', dataType:'boolean', value:false, isPublic:true },
  { key:'auth.human_verification_enabled', category:'auth', dataType:'boolean', value:false, description:'Require "I am not a robot" verification on signup.', isPublic:true },
  { key:'auth.password_min_length', category:'auth', dataType:'number', value:6 },
  { key:'auth.max_login_attempts', category:'auth', dataType:'number', value:5 },
  { key:'auth.session_timeout_minutes', category:'auth', dataType:'number', value:60 },
  { key:'family.enable_creation', category:'family', dataType:'boolean', value:true },
  { key:'family.max_family_spaces_per_user', category:'family', dataType:'number', value:1, description:'Maximum number of family spaces a user can create' },
  { key:'family.max_members', category:'family', dataType:'number', value:50 },
  { key:'family.invitation_expiry_days', category:'family', dataType:'number', value:7 },
  { key:'subscription.enabled', category:'subscription', dataType:'boolean', value:true, isPublic:true },
  { key:'subscription.required_for_system_use', category:'subscription', dataType:'boolean', value:false, description:'If enabled, an active subscription is required to use the system. If disabled, subscription requirements are inactive.', isPublic:true },
  { key:'subscription.charge_scope', category:'subscription', dataType:'string', value:'family_space_owner', description:'Billing scope. family_space_owner = only the family space owner is charged; invited members are not charged.', isPublic:true },
  { key:'subscription.default_currency', category:'subscription', dataType:'string', value:'ETB', isPublic:true },
  { key:'subscription.allow_upgrades', category:'subscription', dataType:'boolean', value:true },
  { key:'subscription.allow_downgrades', category:'subscription', dataType:'boolean', value:true },
  { key:'content.max_image_mb', category:'content', dataType:'number', value:10 },
  { key:'content.max_video_mb', category:'content', dataType:'number', value:100 },
  { key:'storage.provider', category:'storage', dataType:'string', value:'local' },
  { key:'storage.max_storage_gb_per_family', category:'storage', dataType:'number', value:5 },
  { key:'notifications.email_enabled', category:'notifications', dataType:'boolean', value:false },
  { key:'notifications.push_enabled', category:'notifications', dataType:'boolean', value:false },
  { key:'privacy.allow_profile_search', category:'privacy', dataType:'boolean', value:false },
  { key:'privacy.allow_data_export', category:'privacy', dataType:'boolean', value:true },
  { key:'security.enforce_https', category:'security', dataType:'boolean', value:false, requiresRestart:true },
  { key:'security.audit_logging', category:'security', dataType:'boolean', value:true },
  { key:'child_protection.minimum_age', category:'child_protection', dataType:'number', value:13 },
  { key:'child_protection.reporting_enabled', category:'child_protection', dataType:'boolean', value:true },
  { key:'localization.calendar_system', category:'localization', dataType:'string', value:'ethiopian', description:'Primary calendar system for date inputs/display (ethiopian or gregorian). Storage remains Gregorian.', isPublic:true },
  { key:'localization.secondary_calendar_system', category:'localization', dataType:'string', value:'gregorian', description:'Secondary calendar system shown/available for date inputs.', isPublic:true },
  { key:'localization.default_timezone', category:'localization', dataType:'string', value:'Africa/Addis_Ababa', isPublic:true },
  { key:'localization.default_currency', category:'localization', dataType:'string', value:'ETB', isPublic:true },
];

@Injectable()
export class SystemConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults() {
    for (const d of DEFAULTS) {
      await (this.prisma as any).systemConfiguration.upsert({
        where: { key: d.key },
        create: { key:d.key, category:d.category, dataType:d.dataType, valueJson:d.value, description:d.description||null, isPublic:!!d.isPublic, isEditable:d.isEditable!==false, requiresRestart:!!d.requiresRestart },
        update: {},
      }).catch(() => undefined);
    }
  }

  async list(category?: string, includePrivate = false) {
    await this.ensureDefaults();
    return (this.prisma as any).systemConfiguration.findMany({
      where: { ...(category ? { category } : {}), ...(includePrivate ? {} : { isPublic: true }) },
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
  }

  async getByKey(key: string, includePrivate = false) {
    await this.ensureDefaults();
    const row = await (this.prisma as any).systemConfiguration.findUnique({ where: { key } });
    if (!row || (!includePrivate && !row.isPublic)) throw new NotFoundException('Configuration not found');
    return row;
  }

  async update(actorUserId: string, key: string, value: any, reason?: string) {
    await this.assertAdmin(actorUserId);
    await this.ensureDefaults();
    const row = await (this.prisma as any).systemConfiguration.findUnique({ where: { key } });
    if (!row) throw new NotFoundException('Configuration not found');
    const updated = await (this.prisma as any).systemConfiguration.update({ where: { key }, data: { valueJson: value, updatedBy: actorUserId } });
    await (this.prisma as any).configurationHistory.create({ data: { configurationId: row.id, previousValue: row.valueJson, newValue: value, changedBy: actorUserId, changeReason: reason || null } });
    return updated;
  }

  async bulkUpdate(actorUserId: string, items: { key:string; value:any }[]) {
    const out = [];
    for (const item of items || []) out.push(await this.update(actorUserId, item.key, item.value, 'bulk_update'));
    return out;
  }

  async history(actorUserId: string, key: string) {
    await this.assertAdmin(actorUserId);
    const row = await (this.prisma as any).systemConfiguration.findUnique({ where: { key } });
    if (!row) throw new NotFoundException('Configuration not found');
    return (this.prisma as any).configurationHistory.findMany({ where: { configurationId: row.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  async categories() {
    await this.ensureDefaults();
    const rows = await (this.prisma as any).systemConfiguration.findMany({ select: { category: true } });
    return Array.from(new Set(rows.map((r:any)=>r.category))).sort();
  }

  private async assertAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required');
  }
}
