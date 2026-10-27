import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UploadsService } from './uploads.service.js';
import { CreateUploadSignatureDto } from './dto/upload-signature.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import * as currentUserDecorator from '../../common/decorators/current-user.decorator.js';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('signature')
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  createSignature(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.ActiveUserData,
    @Body() dto: CreateUploadSignatureDto,
  ) {
    return this.uploadsService.createSignature(user.id, dto.purpose);
  }
}
