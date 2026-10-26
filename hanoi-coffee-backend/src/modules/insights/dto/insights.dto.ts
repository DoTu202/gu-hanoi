import { IsIn, IsOptional } from 'class-validator';

export const INSIGHTS_RANGES = ['7d', '30d'] as const;
export type InsightsRange = (typeof INSIGHTS_RANGES)[number];

export class InsightsQueryDto {
  @IsOptional()
  @IsIn(INSIGHTS_RANGES, { message: 'range chỉ chấp nhận 7d hoặc 30d' })
  range?: InsightsRange;
}
