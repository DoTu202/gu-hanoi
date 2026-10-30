import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ShopsService } from './shops.service.js';
import { hideWifiPassword } from './hide-wifi-password.js';
import {
  NearbyShopsQueryDto,
  RecordInteractionDto,
} from './dto/nearby-shops.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('shops')
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) {}

  @Get('styles')
  async getStyleTags() {
    return this.shopsService.getAllStyleTags();
  }

  // Public. With a Bearer token: Wi-Fi passwords are included, and with
  // ?personalized=true the ranking uses the user's taste profile.
  @Get('nearby')
  @UseGuards(OptionalJwtAuthGuard)
  async findNearby(
    @Query() query: NearbyShopsQueryDto,
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData | undefined,
  ) {
    const personalizeFor = query.personalized ? user?.id : undefined;
    const { items, personalized } = await this.shopsService.findNearbyFeed(
      query,
      personalizeFor,
    );
    return {
      count: items.length,
      center: {
        lat: query.lat,
        lng: query.lng,
        radiusMeters: query.radiusMeters ?? 3000,
      },
      // Only when requested: false for guests and for users without a taste
      // profile, who get the regular ranking.
      ...(query.personalized && { personalized }),
      items: user ? items : items.map(hideWifiPassword),
    };
  }

  // Keep this static route before the dynamic :slug route.
  @UseGuards(JwtAuthGuard)
  @Get('bookmarks/me')
  async getMyBookmarks(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Query() page: CursorPaginationQueryDto,
  ) {
    return this.shopsService.getMyBookmarkedShops(user.id, page);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':shopId/bookmark')
  async toggleBookmark(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
  ) {
    return this.shopsService.toggleBookmarkShop(user.id, shopId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':shopId/interactions')
  async recordInteraction(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: RecordInteractionDto,
  ) {
    return this.shopsService.recordUserInteraction(user.id, shopId, dto);
  }

  // Public; the Wi-Fi password is only included for signed-in users.
  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  async getBySlug(
    @Param('slug') slug: string,
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData | undefined,
  ) {
    const shop = await this.shopsService.getShopDetailBySlug(slug);
    return user ? shop : hideWifiPassword(shop);
  }
}
