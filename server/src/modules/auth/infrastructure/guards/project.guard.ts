import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PROJECT_KEY } from '../decorators/project.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { JwtPayload } from '../jwt/jwt-payload.interface';

@Injectable()
export class ProjectGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Si el endpoint es @Public, no bloquear: JwtAuthGuard ya maneja is_public.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? false;
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride<string>(PROJECT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const user: JwtPayload | undefined = context.switchToHttp().getRequest().user;
    // Sin user → JwtAuthGuard dejó pasar (is_public=true o @Public). Skip.
    if (!user) return true;
    if (user.role === UserRole.SuperAdmin) return true;
    if (user.project !== required) {
      throw new ForbiddenException(`Requiere proyecto: ${required}`);
    }
    return true;
  }
}
