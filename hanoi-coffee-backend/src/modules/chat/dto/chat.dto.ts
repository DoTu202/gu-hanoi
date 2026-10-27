import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

// Trim before validating so a whitespace-only text fails @IsNotEmpty.
const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class AskAiAssistantDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nội dung câu hỏi không được để trống.' })
  @MaxLength(600)
  prompt!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  // Same ceiling as NearbyShopsQueryDto, since the assistant builds that query directly.
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(500)
  @Max(25000)
  radiusMeters?: number;
}

export class SendDirectMessageDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nội dung tin nhắn không được để trống.' })
  @MaxLength(1000)
  content!: string;
}

// Optional message window; omitting it keeps the full history (original response).
export class MessageLimitQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  messageLimit?: number;
}
