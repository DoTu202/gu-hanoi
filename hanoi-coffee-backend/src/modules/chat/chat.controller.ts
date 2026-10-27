import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service.js';
import {
  AskAiAssistantDto,
  MessageLimitQueryDto,
  SendDirectMessageDto,
} from './dto/chat.dto.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '@prisma/client';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // Public and runs up to 4 spatial queries per call, so it is rate limited.
  @Post('ai-assistant')
  @UseGuards(ThrottlerGuard)
  async askAiAssistant(@Body() dto: AskAiAssistantDto) {
    return this.chatService.askAiAssistant(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('conversations')
  async getMyConversations(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.chatService.getUserConversations(user.id, page);
  }

  @UseGuards(JwtAuthGuard)
  @Get('conversations/:shopIdOrSlug')
  async getOrCreateConversation(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopIdOrSlug') shopIdOrSlug: string,
    @Query() query: MessageLimitQueryDto,
  ) {
    return this.chatService.getOrCreateConversation(
      user.id,
      shopIdOrSlug,
      query.messageLimit,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('conversations/:shopIdOrSlug/messages')
  async sendDirectMessage(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopIdOrSlug') shopIdOrSlug: string,
    @Body() dto: SendDirectMessageDto,
  ) {
    return this.chatService.sendDirectMessage(user.id, shopIdOrSlug, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  @Get('owner-inbox')
  async getOwnerInbox(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query() query: MessageLimitQueryDto,
  ) {
    return this.chatService.getOwnerInboxConversations(
      user.id,
      query.messageLimit,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  @Post('owner-inbox/:conversationId/read')
  @HttpCode(HttpStatus.OK)
  async markReadByOwner(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('conversationId', new ParseUUIDPipe()) conversationId: string,
  ) {
    return this.chatService.markReadByOwner(
      user.id,
      user.role as UserRole,
      conversationId,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  @Post('owner-inbox/:conversationId/reply')
  async replyAsOwner(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('conversationId', new ParseUUIDPipe()) conversationId: string,
    @Body() dto: SendDirectMessageDto,
  ) {
    return this.chatService.replyAsShopOwner(
      user.id,
      user.role as UserRole,
      conversationId,
      dto,
    );
  }
}
