import 'dotenv/config';

// Fail fast at startup instead of silently signing tokens with a guessable secret.
function requireSecret(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 32) {
    throw new Error(
      `Thiếu biến môi trường ${name} (tối thiểu 32 ký tự) trong file .env!`,
    );
  }
  return value;
}

export const getJwtAccessSecret = () => requireSecret('JWT_ACCESS_SECRET');
export const getJwtRefreshSecret = () => requireSecret('JWT_REFRESH_SECRET');
