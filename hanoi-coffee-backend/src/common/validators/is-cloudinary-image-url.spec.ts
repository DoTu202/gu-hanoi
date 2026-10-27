import { validate } from 'class-validator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IsCloudinaryImageUrl } from './is-cloudinary-image-url.js';

class Photo {
  @IsCloudinaryImageUrl()
  url: unknown;
}

const errorsFor = async (url: unknown) => {
  const photo = new Photo();
  photo.url = url;
  return validate(photo);
};

describe('IsCloudinaryImageUrl', () => {
  beforeEach(() => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'gu-hanoi');
    vi.stubEnv('CLOUDINARY_API_KEY', 'key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'secret');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('chấp nhận ảnh trên cloud của app', async () => {
    expect(
      await errorsFor(
        'https://res.cloudinary.com/gu-hanoi/image/upload/v1/hanoi-coffee/a.jpg',
      ),
    ).toHaveLength(0);
  });

  it.each([
    ['cloud khác', 'https://res.cloudinary.com/other/image/upload/v1/a.jpg'],
    [
      'video thay vì ảnh',
      'https://res.cloudinary.com/gu-hanoi/video/upload/v1/a.mp4',
    ],
    [
      'http không mã hoá',
      'http://res.cloudinary.com/gu-hanoi/image/upload/v1/a.jpg',
    ],
    [
      'domain giả',
      'https://res.cloudinary.com.evil.com/gu-hanoi/image/upload/a.jpg',
    ],
    [
      'tên cloud là tiền tố',
      'https://res.cloudinary.com/gu-hanoi-evil/image/upload/a.jpg',
    ],
    ['không phải chuỗi', 123],
  ])('từ chối %s', async (_, url) => {
    const errors = await errorsFor(url);
    expect(errors[0].constraints).toHaveProperty('isCloudinaryImageUrl');
  });

  it('chưa cấu hình Cloudinary thì từ chối mọi URL', async () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '');
    expect(
      await errorsFor(
        'https://res.cloudinary.com/gu-hanoi/image/upload/v1/a.jpg',
      ),
    ).toHaveLength(1);
  });
});
