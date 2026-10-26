import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { UsersService } from './users.service.js';
import {
  AdminListUsersQueryDto,
  AdminUpdateUserRoleDto,
  AdminUpdateUserStatusDto,
} from './dto/admin-users.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async listUsers(@Query() query: AdminListUsersQueryDto) {
    return this.usersService.listUsers(query);
  }

  @Patch(':userId/status')
  async setUserStatus(
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: AdminUpdateUserStatusDto,
  ) {
    return this.usersService.setUserStatus(admin.id, userId, dto);
  }

  @Patch(':userId/role')
  async setUserRole(
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: AdminUpdateUserRoleDto,
  ) {
    return this.usersService.setUserRole(admin.id, userId, dto);
  }
}
