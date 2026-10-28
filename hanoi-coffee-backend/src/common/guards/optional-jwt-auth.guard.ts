import { ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

// For public routes that show more to signed-in users (personalized ranking,
// Wi-Fi passwords). Without a token the request stays anonymous. A token that
// is sent must be valid: an expired one gets a 401, and the app refreshes and
// retries, so signed-in users never silently lose what they should see.
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();
    if (!request.headers.authorization) {
      return true;
    }
    return super.canActivate(context);
  }
}
