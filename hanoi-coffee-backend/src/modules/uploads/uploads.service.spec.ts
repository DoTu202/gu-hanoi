import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadsService, signCloudinaryParams } from './uploads.service.js';
import { isOwnCloudinaryImageUrl } from '../../config/cloudinary.config.js';

describe('signCloudinaryParams()', () => {
  // Worked examples from https://cloudinary.com/documentation/authentication_signatures
  it('khớp ví dụ chỉ có timestamp trong tài liệu Cloudinary', () => {
    expect(signCloudinaryParams({ timestamp: 1315060510 }, 'abcd')).toBe(
      'a21ad0f63beb4de2e5575204b79ab90bffb02c10',
    );
  });

  it('sắp xếp tham số theo tên trước khi ký (ví dụ eager + public_id)', () => {
    expect(
      signCloudinaryParams(
        {
          timestamp: 1315060510,
          public_id: 'sample_image',
          eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
        },
        'abcd',
      ),
    ).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });
});

describe('UploadsService', () => {
  const service = new UploadsService();

  beforeEach(() => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo-cloud');
    vi.stubEnv('CLOUDINARY_API_KEY', 'key-123');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'secret-xyz');
    vi.stubEnv('CLOUDINARY_UPLOAD_FOLDER', 'hc');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('ký folder theo mục đích, public_id gắn userId và không lộ secret', () => {
    const result = service.createSignature('user-1', 'avatar');
    const { signature, api_key, ...signed } = result.fields;

    expect(result.uploadUrl).toBe(
      'https://api.cloudinary.com/v1_1/demo-cloud/image/upload',
    );
    expect(signed.folder).toBe('hc/avatar');
    expect(signed.public_id).toMatch(/^user-1-/);
    expect(api_key).toBe('key-123');
    expect(signature).toBe(signCloudinaryParams(signed, 'secret-xyz'));
    expect(JSON.stringify(result)).not.toContain('secret-xyz');
  });

  it('ném 503 khi chưa cấu hình Cloudinary', () => {
    vi.stubEnv('CLOUDINARY_API_SECRET', '');
    expect(() => service.createSignature('user-1', 'avatar')).toThrow(
      ServiceUnavailableException,
    );
  });

  it('chỉ chấp nhận URL ảnh thuộc cloud của mình', () => {
    expect(
      isOwnCloudinaryImageUrl(
        'https://res.cloudinary.com/demo-cloud/image/upload/v1/hc/avatar/a.jpg',
      ),
    ).toBe(true);
    expect(
      isOwnCloudinaryImageUrl(
        'https://res.cloudinary.com/other-cloud/image/upload/v1/a.jpg',
      ),
    ).toBe(false);
    expect(isOwnCloudinaryImageUrl('https://evil.example/a.jpg')).toBe(false);
  });
});
