import { Injectable, Logger } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

const JWT_SHAPE = /^[\w-]+\.[\w-]+\.[\w-]+$/;

export interface GoogleIdentity {
  googleId: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
}

// Checks Google ID tokens sent by the app (signature, expiry, issuer and that
// the audience is one of our OAuth client IDs). GOOGLE_CLIENT_IDS is a comma
// separated list: the Web client ID the app passes as `webClientId`, plus the
// iOS one later. Without it, Google sign-in is off.
@Injectable()
export class GoogleTokenVerifier {
  private readonly logger = new Logger(GoogleTokenVerifier.name);
  private readonly client = new OAuth2Client();
  private readonly audience = (process.env.GOOGLE_CLIENT_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  isConfigured(): boolean {
    return this.audience.length > 0;
  }

  /** The identity in the token, or null when Google rejects it. */
  async verify(idToken: string): Promise<GoogleIdentity | null> {
    // verifyIdToken downloads Google's certificates first; reject garbage
    // before that network call.
    if (!JWT_SHAPE.test(idToken)) return null;
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.audience,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) return null;
      return {
        googleId: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
        name: payload.name ?? null,
      };
    } catch (error) {
      this.logger.warn(
        `ID token Google không hợp lệ: ${error instanceof Error ? error.message : error}`,
      );
      return null;
    }
  }
}
