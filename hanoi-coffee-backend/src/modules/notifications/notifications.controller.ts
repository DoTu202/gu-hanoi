import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import {
  MarkNotificationsReadDto,
  RegisterDeviceDto,
  UnregisterDeviceDto,
} from './dto/notifications.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.notificationsService.listMine(user.id, page);
  }

  @Get('unread-count')
  unreadCount(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
  ) {
    return this.notificationsService.unreadCount(user.id);
  }

  @Post('read')
  @HttpCode(HttpStatus.OK)
  markRead(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Body() dto: MarkNotificationsReadDto,
  ) {
    return this.notificationsService.markRead(user.id, dto.ids);
  }

  @Post('devices')
  registerDevice(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.notificationsService.registerDevice(user.id, dto);
  }

  // Called on sign-out so this device stops receiving the account's pushes.
  @Delete('devices')
  unregisterDevice(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Body() dto: UnregisterDeviceDto,
  ) {
    return this.notificationsService.unregisterDevice(user.id, dto.token);
  }
}
