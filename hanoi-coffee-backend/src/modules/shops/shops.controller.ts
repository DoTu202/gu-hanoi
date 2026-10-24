import { Controller, Get, Param, Query, Post, UseGuards, Body} from '@nestjs/common';
import { ShopsService } from './shops.service.js';
import { NearbyShopsQueryDto, RecordInteractionDto } from './dto/nearby-shops.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('shops')
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) {}

  // GET /api/v1/shops/styles
  @Get('styles')
  async getStyleTags() {
    return this.shopsService.getAllStyleTags();
  }

  // GET /api/v1/shops/nearby?lat=21.0285&lng=105.8542&radiusMeters=3000
  @Get('nearby')
  async findNearby(@Query() query: NearbyShopsQueryDto) {
    const items = await this.shopsService.findRecommendedNearbyShops(query);
    return {
      count: items.length,
      center: {
        lat: query.lat,
        lng: query.lng,
        radiusMeters: query.radiusMeters ?? 3000,
      },
      items,
    };
  }

  // Retrieve the authenticated user's bookmarked coffee shops
  // IMPORTANT: Static route 'bookmarks/me' must precede dynamic route ':slug' to prevent route collisions
  @UseGuards(JwtAuthGuard)
  @Get('bookmarks/me')
  async getMyBookmarks(@currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData) {
    return this.shopsService.getMyBookmarkedShops(user.id);
  }

  // Toggle bookmark / favorite status for a coffee shop
  @UseGuards(JwtAuthGuard)
  @Post(':shopId/bookmark')
  async toggleBookmark(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId') shopId: string,
  ) {
    return this.shopsService.toggleBookmarkShop(user.id, shopId);
  }

  // Log user engagement interactions (VIEW_MARKER, READ_MARKDOWN, GET_DIRECTIONS, SHARE)
  @UseGuards(JwtAuthGuard)
  @Post(':shopId/interactions')
  async recordInteraction(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId') shopId: string,
    @Body() dto: RecordInteractionDto,
  ) {
    return this.shopsService.recordUserInteraction(user.id, shopId, dto);
  }

  // GET /api/v1/shops/:slug - Retrieve detailed coffee shop profile by slug
  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    return this.shopsService.getShopDetailBySlug(slug);
  }
}