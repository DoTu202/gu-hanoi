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
import { NearbyShopsQueryDto, RecordInteractionDto } from './dto/nearby-shops.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('shops')
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) {}

  @Get('styles')
  async getStyleTags() {
    return this.shopsService.getAllStyleTags();
  }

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

  // Keep this static route before the dynamic :slug route.
  @UseGuards(JwtAuthGuard)
  @Get('bookmarks/me')
  async getMyBookmarks(@currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData) {
    return this.shopsService.getMyBookmarkedShops(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':shopId/bookmark')
  async toggleBookmark(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
  ) {
    return this.shopsService.toggleBookmarkShop(user.id, shopId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':shopId/interactions')
  async recordInteraction(
    @currentUserDecorator.CurrentUser() user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Body() dto: RecordInteractionDto,
  ) {
    return this.shopsService.recordUserInteraction(user.id, shopId, dto);
  }

  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    return this.shopsService.getShopDetailBySlug(slug);
  }
}