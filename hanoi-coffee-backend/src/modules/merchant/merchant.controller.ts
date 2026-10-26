import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { MerchantService } from './merchant.service.js';
import {
  CreateMenuItemDto,
  OwnerQuickUpdateShopDto,
  OwnerReplyDto,
  OwnerReviewsQueryDto,
  SetTemporaryClosureDto,
  UpdateMenuItemDto,
} from './dto/merchant.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

const actorOf = (user: currentUserDecorator.ActiveUserData) => ({
  id: user.id,
  role: user.role as UserRole,
});

// Owner tools that apply immediately (no moderation request). Every route
// checks in the service that the shop belongs to the caller; ADMIN bypasses.
@Controller('merchant')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}

  @Patch('shops/:shopId')
  quickUpdateShop(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: OwnerQuickUpdateShopDto,
  ) {
    return this.merchantService.quickUpdateShop(actorOf(user), shopId, dto);
  }

  @Post('shops/:shopId/menu-items')
  createMenuItem(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: CreateMenuItemDto,
  ) {
    return this.merchantService.createMenuItem(actorOf(user), shopId, dto);
  }

  @Patch('shops/:shopId/menu-items/:itemId')
  updateMenuItem(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.merchantService.updateMenuItem(
      actorOf(user),
      shopId,
      itemId,
      dto,
    );
  }

  @Delete('shops/:shopId/menu-items/:itemId')
  deleteMenuItem(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    return this.merchantService.deleteMenuItem(actorOf(user), shopId, itemId);
  }

  @Put('shops/:shopId/temporary-closure')
  setTemporaryClosure(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: SetTemporaryClosureDto,
  ) {
    return this.merchantService.setTemporaryClosure(actorOf(user), shopId, dto);
  }

  @Delete('shops/:shopId/temporary-closure')
  clearTemporaryClosure(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
  ) {
    return this.merchantService.clearTemporaryClosure(actorOf(user), shopId);
  }

  @Get('shops/:shopId/reviews')
  listShopReviews(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Query() query: OwnerReviewsQueryDto,
  ) {
    return this.merchantService.listShopReviews(actorOf(user), shopId, query);
  }

  @Get('shops/:shopId/change-logs')
  listChangeLogs(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.merchantService.listChangeLogs(actorOf(user), shopId, page);
  }

  @Put('reviews/:reviewId/reply')
  replyToReview(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Body() dto: OwnerReplyDto,
  ) {
    return this.merchantService.replyToReview(actorOf(user), reviewId, dto);
  }

  @Delete('reviews/:reviewId/reply')
  deleteReviewReply(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
  ) {
    return this.merchantService.deleteReviewReply(actorOf(user), reviewId);
  }
}
