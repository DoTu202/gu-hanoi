import { Controller, Get, Param, Query } from '@nestjs/common';
import { ShopsService } from './shops.service.js';
import { NearbyShopsQueryDto } from './dto/nearby-shops.dto.js';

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

  // GET /api/v1/shops/:slug
  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    return this.shopsService.getShopDetailBySlug(slug);
  }
}