import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { InsightsService } from './insights.service.js';
import { InsightsQueryDto } from './dto/insights.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('merchant/shops')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SHOP_OWNER, UserRole.ADMIN)
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get(':shopId/insights')
  getShopInsights(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Param('shopId', new ParseUUIDPipe()) shopId: string,
    @Query() query: InsightsQueryDto,
  ) {
    return this.insightsService.getShopInsights(
      user.id,
      user.role as UserRole,
      shopId,
      query.range ?? '7d',
    );
  }
}
