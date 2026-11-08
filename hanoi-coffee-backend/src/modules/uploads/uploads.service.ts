import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { getCloudinaryConfig } from '../../config/cloudinary.config.js';
import { UploadPurpose } from './dto/upload-signature.dto.js';

const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,heic';
// Avatar: cắt vuông 512px theo khuôn mặt ngay khi tải lên, ảnh gốc to không được lưu.
const AVATAR_TRANSFORMATION = 'c_fill,g_face,w_512,h_512';
const SIGNATURE_TTL_SECONDS = 60 * 60; // Cloudinary accepts a signature for 1 hour.

// Cloudinary signed-upload signature: sort the signed params by name, join as
// `k=v&k=v`, append the API secret, SHA-1 hex. `file`, `cloud_name`,
// `resource_type` and `api_key` are never signed.
export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1')
    .update(toSign + apiSecret)
    .digest('hex');
}

@Injectable()
export class UploadsService {
  // The client uploads straight to Cloudinary with these fields; the server
  // fixes folder, file name and formats, and the secret never leaves the API.
  createSignature(userId: string, purpose: UploadPurpose) {
    const config = getCloudinaryConfig();
    if (!config) {
      throw new ServiceUnavailableException(
        'Tính năng tải ảnh chưa được cấu hình trên máy chủ. Vui lòng thử lại sau.',
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signedParams = {
      allowed_formats: ALLOWED_FORMATS,
      folder: `${config.baseFolder}/${purpose}`,
      public_id: `${userId}-${randomUUID()}`,
      timestamp,
      ...(purpose === 'avatar' && { transformation: AVATAR_TRANSFORMATION }),
    };

    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
      fields: {
        ...signedParams,
        api_key: config.apiKey,
        signature: signCloudinaryParams(signedParams, config.apiSecret),
      },
      expiresAt: new Date((timestamp + SIGNATURE_TTL_SECONDS) * 1000),
    };
  }
}
