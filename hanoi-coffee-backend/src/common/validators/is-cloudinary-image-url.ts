import { ValidationOptions, ValidateBy, buildMessage } from 'class-validator';
import { isOwnCloudinaryImageUrl } from '../../config/cloudinary.config.js';

// Only images uploaded through POST /uploads/signature are accepted, so users
// can't point the app at arbitrary external images (tracking pixels, abuse).
export function IsCloudinaryImageUrl(validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isCloudinaryImageUrl',
      validator: {
        validate: (value) => isOwnCloudinaryImageUrl(value),
        defaultMessage: buildMessage(
          (eachPrefix) =>
            `${eachPrefix}$property phải là ảnh đã tải lên qua ứng dụng`,
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
