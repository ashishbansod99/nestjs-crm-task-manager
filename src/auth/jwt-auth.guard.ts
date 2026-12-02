import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import type { PublicUser } from './auth.service';

export interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: PublicUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];

    if (!token) {
      throw new UnauthorizedException('Bearer token required');
    }

    let payload: { sub?: number };

    try {
      payload = await this.jwt.verifyAsync<{ sub?: number }>(token, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const id = payload.sub;

    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) {
      throw new UnauthorizedException('Invalid token subject');
    }

    request.user = await this.authService.getPublicUser(id);
    return true;
  }
}