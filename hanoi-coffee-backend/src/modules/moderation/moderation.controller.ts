// File: src/modules/moderation/moderation.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ModerationService } from './moderation.service.js';
import {
  SubmitNewShopDto,
  ClaimExistingShopDto,
  AdminApproveRequestDto,
  AdminRejectRequestDto,
} from './dto/moderation.dto.js'    ;
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';
import { ModerationStatus, UserRole } from '@prisma/client';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard) // LUÔN ĐẶT JwtAuthGuard TRƯỚC RolesGuard!
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  // ==========================================================================
  // CỤM API DÀNH CHO CHỦ QUÁN (SHOP_OWNER)
  // ==========================================================================

  // POST /api/v1/merchant/submissions
  @Post('merchant/submissions')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async submitNewShop(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Body() dto: SubmitNewShopDto, 
  ) {
    return this.moderationService.submitNewShop(user.id, dto);
  }

  // POST /api/v1/merchant/shops/:shopId/claim
  @Post('merchant/shops/:shopId/claim')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async claimExistingShop(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId') shopId: string,
    @Body() dto: ClaimExistingShopDto,
  ) {
    return this.moderationService.submitClaimShop(user.id, shopId, dto);
  }

  // GET /api/v1/merchant/my-requests
  @Get('merchant/my-requests')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async getMyRequests(@currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData) {
    return this.moderationService.getMyRequests(user.id);
  }

  // ==========================================================================
  // CỤM API DÀNH RIÊNG CHO QUẢN TRỊ VIÊN (ADMIN)
  // ==========================================================================

  // GET /api/v1/admin/moderation-requests?status=PENDING
  @Get('admin/moderation-requests')
  @Roles(UserRole.ADMIN)
  async listPending(@Query('status') status?: ModerationStatus) {
    return this.moderationService.listRequestsByStatus(
      status || ModerationStatus.PENDING,
    );
  }

  // POST /api/v1/admin/moderation-requests/:id/approve
  @Post('admin/moderation-requests/:id/approve')
  @Roles(UserRole.ADMIN)
  async approve(
    @Param('id') requestId: string,
    @currentUserDecorator.CurrentUser() admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminApproveRequestDto,
  ) {
    return this.moderationService.approveRequest(requestId, admin.id, dto);
  }

  // POST /api/v1/admin/moderation-requests/:id/reject
  @Post('admin/moderation-requests/:id/reject')
  @Roles(UserRole.ADMIN)
  async reject(
    @Param('id') requestId: string,
    @currentUserDecorator.CurrentUser() admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminRejectRequestDto,
  ) {
    return this.moderationService.rejectRequest(requestId, admin.id, dto);
  }
}
