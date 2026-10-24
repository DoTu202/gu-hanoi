import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto, LoginDto, UpdateTasteProfileDto, RefreshTokenDto } from './dto/auth.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import type { ActiveUserData } from '../../common/decorators/current-user.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/v1/auth/register
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // POST /api/v1/auth/login
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // GET /api/v1/auth/me - Retrieve current authenticated user profile and roles
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: ActiveUserData) {
    return this.authService.getMyProfile(user.id);
  }

  // POST /api/v1/auth/me/taste-profile - Update onboarding taste preferences
  @UseGuards(JwtAuthGuard)
  @Post('me/taste-profile')
  async updateTasteProfile(
    @CurrentUser() user: ActiveUserData,
    @Body() dto: UpdateTasteProfileDto,
  ) {
    return this.authService.updateMyTasteProfile(user.id, dto);
  }

  // POST /api/v1/auth/refresh - Renew Access Token using Refresh Token
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshTokens(dto);
  }

  // POST /api/v1/auth/logout - Secure logout: clear hashedRefreshToken in database
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: ActiveUserData) {
    return this.authService.logout(user.id);
  }
}

