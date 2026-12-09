import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../jwt/jwt-payload.interface';
import { UsersService } from '../../application/services/users.service';

interface ActiveCacheEntry {
  isActive: boolean;
  expiresAt: number;
}

const ACTIVE_CACHE_TTL_MS = 60_000;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  /**
   * Caché en memoria del estado isActive por userId.
   * Trade-off: hasta 60s de staleness al desactivar/reactivar.
   * Evita un SELECT por cada request.
   */
  private readonly activeCache = new Map<string, ActiveCacheEntry>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Falta el token Bearer');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) throw new UnauthorizedException('Token vacío');

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    // Defensa: el token puede ser válido pero el usuario pudo ser desactivado.
    const isActive = await this.isUserActive(payload.sub);
    if (!isActive) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    req.user = payload;
    return true;
  }

  private async isUserActive(userId: string): Promise<boolean> {
    const now = Date.now();
    const cached = this.activeCache.get(userId);
    if (cached && cached.expiresAt > now) return cached.isActive;

    const user = await this.users.findById(userId);
    const isActive = !!user?.isActive;
    this.activeCache.set(userId, {
      isActive,
      expiresAt: now + ACTIVE_CACHE_TTL_MS,
    });
    return isActive;
  }
}
