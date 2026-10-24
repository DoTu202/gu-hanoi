import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { AskAiAssistantDto, SendDirectMessageDto } from './dto/chat.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // POST /api/v1/chat/ai-assistant
  @Post('ai-assistant')
  async askAiAssistant(@Body() dto: AskAiAssistantDto) {
    return this.chatService.askAiAssistant(dto);
  }

  // GET /api/v1/chat/conversations
  @UseGuards(JwtAuthGuard)
  @Get('conversations')
  async getMyConversations(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
  ) {
    return this.chatService.getUserConversations(user.id);
  }

  // GET /api/v1/chat/conversations/:shopIdOrSlug
  @UseGuards(JwtAuthGuard)
  @Get('conversations/:shopIdOrSlug')
  async getOrCreateConversation(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopIdOrSlug') shopIdOrSlug: string,
  ) {
    return this.chatService.getOrCreateConversation(user.id, shopIdOrSlug);
  }

  // POST /api/v1/chat/conversations/:shopIdOrSlug/messages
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
}
