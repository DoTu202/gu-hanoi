import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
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
  UpdateShopInfoRequestDto,
  AdminDirectCreateShopDto,
  AdminUpdateShopStatusDto,
  AdminRequestRevisionDto,
  AdminUpdateShopDto,
} from './dto/moderation.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ModerationStatus, UserRole } from '@prisma/client';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard) // Authenticate before checking roles.
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  // Merchant endpoints.

  @Post('merchant/submissions')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async submitNewShop(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Body() dto: SubmitNewShopDto,
  ) {
    return this.moderationService.submitNewShop(user.id, dto);
  }

  @Post('merchant/shops/:shopId/claim')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async claimExistingShop(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: ClaimExistingShopDto,
  ) {
    return this.moderationService.submitClaimShop(user.id, shopId, dto);
  }

  @Get('merchant/my-shops')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async getMyOwnedShops(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
  ) {
    return this.moderationService.getMyOwnedShops(user.id);
  }

  @Patch('merchant/shops/:shopId/update-request')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async requestShopInfoUpdate(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: UpdateShopInfoRequestDto,
  ) {
    return this.moderationService.submitUpdateShopInfo(
      user.id,
      user.role as UserRole,
      shopId,
      dto,
    );
  }

  @Get('merchant/my-requests')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async getMyRequests(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
  ) {
    return this.moderationService.getMyRequests(user.id);
  }

  // Body shape depends on the request type, so it is validated in the service.
  @Patch('merchant/requests/:id')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  async resubmitRequest(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('id', new ParseUUIDPipe()) requestId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.moderationService.resubmitRequest(
      user.id,
      user.role as UserRole,
      requestId,
      body,
    );
  }

  @Post('merchant/requests/:id/cancel')
  @Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async cancelRequest(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('id', new ParseUUIDPipe()) requestId: string,
  ) {
    return this.moderationService.cancelRequest(user.id, requestId);
  }

  // Admin moderation endpoints.

  @Get('admin/moderation-requests')
  @Roles(UserRole.ADMIN)
  async listPending(
    @Query('status', new ParseEnumPipe(ModerationStatus, { optional: true }))
    status?: ModerationStatus,
  ) {
    return this.moderationService.listRequestsByStatus(
      status || ModerationStatus.PENDING,
    );
  }

  @Post('admin/moderation-requests/:id/approve')
  @Roles(UserRole.ADMIN)
  async approve(
    @Param('id', new ParseUUIDPipe()) requestId: string,
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminApproveRequestDto,
  ) {
    return this.moderationService.approveRequest(requestId, admin.id, dto);
  }

  @Post('admin/moderation-requests/:id/request-revision')
  @Roles(UserRole.ADMIN)
  async requestRevision(
    @Param('id', new ParseUUIDPipe()) requestId: string,
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminRequestRevisionDto,
  ) {
    return this.moderationService.requestRevision(requestId, admin.id, dto);
  }

  @Get('admin/moderation-requests/:id/audit-logs')
  @Roles(UserRole.ADMIN)
  async getAuditLogs(@Param('id', new ParseUUIDPipe()) requestId: string) {
    return this.moderationService.getRequestAuditLogs(requestId);
  }

  @Post('admin/moderation-requests/:id/reject')
  @Roles(UserRole.ADMIN)
  async reject(
    @Param('id', new ParseUUIDPipe()) requestId: string,
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminRejectRequestDto,
  ) {
    return this.moderationService.rejectRequest(requestId, admin.id, dto);
  }

  // List all shops for Admin Catalog & Merchant Claim search.
  @Get('admin/shops')
  @Roles(UserRole.ADMIN, UserRole.SHOP_OWNER)
  async adminListShops(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query('q') q?: string,
  ) {
    return this.moderationService.listAllShopsForCatalog(
      user.role as UserRole,
      q,
    );
  }

  // Create and publish a shop without the review queue.
  @Post('admin/shops')
  @Roles(UserRole.ADMIN)
  async adminCreateShop(
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminDirectCreateShopDto,
  ) {
    return this.moderationService.adminDirectCreateShop(admin.id, dto);
  }

  // Edit an existing shop's content, photos, hours, scores and location.
  @Patch('admin/shops/:shopId')
  @Roles(UserRole.ADMIN)
  async adminUpdateShop(
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: AdminUpdateShopDto,
  ) {
    return this.moderationService.adminUpdateShop(shopId, dto);
  }

  // Update shop visibility status.
  @Patch('admin/shops/:shopId/status')
  @Roles(UserRole.ADMIN)
  async adminUpdateStatus(
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: AdminUpdateShopStatusDto,
  ) {
    return this.moderationService.adminUpdateShopStatus(shopId, dto);
  }
}
