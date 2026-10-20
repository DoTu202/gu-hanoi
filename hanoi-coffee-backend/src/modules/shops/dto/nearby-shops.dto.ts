import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class NearbyShopsQueryDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Vĩ độ (lat) phải là một số hợp lệ' })
  @Min(-90)
  @Max(90)
  lat: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'Kinh độ (lng) phải là một số hợp lệ' })
  @Min(-180)
  @Max(180)
  lng: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(25000)
  radiusMeters?: number = 3000; // Mặc định quét bán kính 3km (3000m)

  @IsOptional()
  @IsString()
  district?: string; // "Ba Đình", "Hoàn Kiếm", "Tây Hồ,..."

  @IsOptional()
  @IsString()
  styleCode?: string; // "SPECIALTY", "MATCHA_TEA", "WORK_STUDY,.."

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  hasCarParking?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isPetFriendly?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  needsWorkTable?: boolean;
}