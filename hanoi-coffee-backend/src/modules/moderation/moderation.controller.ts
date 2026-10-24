import {
  Body,
  Controller,
  Get,
  Param,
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
    @Param('shopId') shopId: string,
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
    @Param('shopId') shopId: string,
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


  // Admin moderation endpoints.

  @Get('admin/moderation-requests')
  @Roles(UserRole.ADMIN)
  async listPending(@Query('status') status?: ModerationStatus) {
    return this.moderationService.listRequestsByStatus(
      status || ModerationStatus.PENDING,
    );
  }

  @Post('admin/moderation-requests/:id/approve')
  @Roles(UserRole.ADMIN)
  async approve(
    @Param('id') requestId: string,
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminApproveRequestDto,
  ) {
    return this.moderationService.approveRequest(requestId, admin.id, dto);
  }

  @Post('admin/moderation-requests/:id/reject')
  @Roles(UserRole.ADMIN)
  async reject(
    @Param('id') requestId: string,
    @currentUserDecorator.CurrentUser()
    admin: currentUserDecorator.ActiveUserData,
    @Body() dto: AdminRejectRequestDto,
  ) {
    return this.moderationService.rejectRequest(requestId, admin.id, dto);
  }

  // List all shops for Admin Catalog & Merchant Claim search.
  @Get('admin/shops')
  @Roles(UserRole.ADMIN, UserRole.SHOP_OWNER)
  async adminListShops(@Query('q') q?: string) {
    return this.moderationService.listAllShopsForCatalog(q);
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

  // Update shop visibility status.
  @Patch('admin/shops/:shopId/status')
  @Roles(UserRole.ADMIN)
  async adminUpdateStatus(
    @Param('shopId') shopId: string,
    @Body() dto: AdminUpdateShopStatusDto,
  ) {
    return this.moderationService.adminUpdateShopStatus(shopId, dto);
  }
}
