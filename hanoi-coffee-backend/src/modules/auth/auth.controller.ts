import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import {
  RegisterDto,
  LoginDto,
  UpdateTasteProfileDto,
  RefreshTokenDto,
  UpdateProfileDto,
  ChangePasswordDto,
  DeleteAccountDto,
} from './dto/auth.dto.js';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { ActiveUserData } from '../../common/decorators/current-user.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: ActiveUserData) {
    return this.authService.getMyProfile(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMe(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateMyProfile(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me')
  async deleteMe(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: DeleteAccountDto,
  ) {
    return this.authService.deleteMyAccount(user.id, dto);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.id, dto);
  }

  // PATCH is the documented method and what the mobile app sends.
  @UseGuards(JwtAuthGuard)
  @Patch('me/taste-profile')
  async patchTasteProfile(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: UpdateTasteProfileDto,
  ) {
    return this.authService.updateMyTasteProfile(user.id, dto);
  }

  // Kept for clients that already use POST.
  @UseGuards(JwtAuthGuard)
  @Post('me/taste-profile')
  async updateTasteProfile(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: UpdateTasteProfileDto,
  ) {
    return this.authService.updateMyTasteProfile(user.id, dto);
  }

  @Post('refresh')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshTokens(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: ActiveUserData) {
    return this.authService.logout(user.id);
  }
}
