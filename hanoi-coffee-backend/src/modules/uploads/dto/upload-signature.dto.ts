import { IsIn } from 'class-validator';

// Each purpose gets its own folder so images are easy to audit and clean up.
export const UPLOAD_PURPOSES = [
  'avatar',
  'shop-cover',
  'shop-gallery',
  'menu-item',
  'review-photo',
  'proof',
] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

export class CreateUploadSignatureDto {
  @IsIn(UPLOAD_PURPOSES, {
    message: `purpose chỉ chấp nhận: ${UPLOAD_PURPOSES.join(', ')}`,
  })
  purpose: UploadPurpose;
}
