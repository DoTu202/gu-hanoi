import { ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

// For public routes that can personalize their response. The token is only
// checked when the client asks for personalization and sends one; other
// requests stay anonymous, so an expired token can't break a public screen.
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      query: Record<string, unknown>;
    }>();
    const wantsPersonalization = request.query.personalized === 'true';
    if (!wantsPersonalization || !request.headers.authorization) {
      return true;
    }
    return super.canActivate(context);
  }
}
