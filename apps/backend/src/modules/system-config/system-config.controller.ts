import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { SystemConfigService } from './system-config.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';

@Controller('system-config')
export class SystemConfigController {
  constructor(private readonly svc: SystemConfigService) {}

  @Public() @Get('public') listPublic() { return this.svc.list(undefined, false); }
  @Public() @Get('public/:category') listPublicCategory(@Param('category') category: string) { return this.svc.list(category, false); }

  @Get() list(@CurrentUser() user: AuthUser) { return this.svc.list(undefined, true); }
  @Get('categories') categories() { return this.svc.categories(); }
  @Get('category/:category') listCategory(@Param('category') category: string) { return this.svc.list(category, true); }
  @Get(':key') get(@Param('key') key: string) { return this.svc.getByKey(key, true); }
  @Patch(':key') update(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() body: { value:any; reason?:string }) { return this.svc.update(user.userId, key, body?.value, body?.reason); }
  @Patch('bulk/update') bulk(@CurrentUser() user: AuthUser, @Body() body: { items:{key:string;value:any}[] }) { return this.svc.bulkUpdate(user.userId, body?.items || []); }
  @Get(':key/history') history(@CurrentUser() user: AuthUser, @Param('key') key: string) { return this.svc.history(user.userId, key); }
}
