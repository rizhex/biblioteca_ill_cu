import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../persistence/typeorm/entities/user.model';
import { JwtPayload } from '../jwt/jwt-payload.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const user: JwtPayload | undefined = context.switchToHttp().getRequest().user;
    if (!user) throw new ForbiddenException('No autenticado');
    // SuperAdmin siempre pasa (equivalente a "todos los roles")
    if (user.role === UserRole.SuperAdmin) return true;
    if (!required.includes(user.role)) {
      throw new ForbiddenException(`Requiere rol: ${required.join(', ')}`);
    }
    return true;
  }
}
