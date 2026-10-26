import 'dotenv/config';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  baseFolder: string;
}

// Optional integration: photo uploads are disabled (503) until all three
// credentials are set, but the rest of the API keeps working.
export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }
  return {
    cloudName,
    apiKey,
    apiSecret,
    baseFolder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'hanoi-coffee',
  };
}

// Delivery URLs of images uploaded to our own cloud, e.g.
// https://res.cloudinary.com/<cloud>/image/upload/v123/hanoi-coffee/avatar/x.jpg
export function isOwnCloudinaryImageUrl(value: unknown): boolean {
  const config = getCloudinaryConfig();
  if (!config || typeof value !== 'string') {
    return false;
  }
  return value.startsWith(
    `https://res.cloudinary.com/${config.cloudName}/image/upload/`,
  );
}
