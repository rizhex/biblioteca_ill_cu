import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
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
  private readonly activeCache = new Map<string, ActiveCacheEntry>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly users: UsersService,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;

    if (isPublic) {
      // Auth opcional: si hay token válido, setear req.user. Nunca lanza.
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.slice('Bearer '.length).trim();
        if (token) {
          try {
            const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
            const isActive = await this.isUserActive(payload.sub);
            if (isActive) req.user = payload;
          } catch {
            // Token inválido o expirado → ignorar, tratar como guest
          }
        }
      }
      return true;
    }

    // DIGECU: lectura publica si el admin activo is_public (solo GET/HEAD)
    const method = String(req.method ?? 'GET').toUpperCase();
    const url: string = String(req.originalUrl ?? req.url ?? '');
    if ((method === 'GET' || method === 'HEAD') && url.startsWith('/api/digecu')) {
      if (await this.isDigecuPublic()) {
        if (authHeader?.startsWith('Bearer ')) {
          const token = authHeader.slice('Bearer '.length).trim();
          if (token) {
            try {
              const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
              const isActive = await this.isUserActive(payload.sub);
              if (isActive) req.user = payload;
            } catch { /* token invalido -> guest */ }
          }
        }
        return true;
      }
    }

    // ATLAS: lectura publica si is_public (solo GET/HEAD)
    if ((method === 'GET' || method === 'HEAD') && url.startsWith('/api/atlas')) {
      if (await this.isAtlasPublic()) {
        if (authHeader?.startsWith('Bearer ')) {
          const token = authHeader.slice('Bearer '.length).trim();
          if (token) {
            try {
              const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
              const isActive = await this.isUserActive(payload.sub);
              if (isActive) req.user = payload;
            } catch { /* token invalido -> guest */ }
          }
        }
        return true;
      }
    }

    // Ruta protegida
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

    const isActive = await this.isUserActive(payload.sub);
    if (!isActive) throw new UnauthorizedException('Usuario desactivado');

    req.user = payload;
    return true;
  }

  private digecuPublicCache: { value: boolean; expiresAt: number } | null = null;

  private async isDigecuPublic(): Promise<boolean> {
    const now = Date.now();
    if (this.digecuPublicCache && this.digecuPublicCache.expiresAt > now) {
      return this.digecuPublicCache.value;
    }
    try {
      const rows = await this.dataSource.query(
        `SELECT is_public FROM digecu.settings WHERE id = 1`,
      );
      const value = !!rows?.[0]?.is_public;
      this.digecuPublicCache = { value, expiresAt: now + 5_000 };
      return value;
    } catch {
      return false;
    }
  }

  private atlasPublicCache: { value: boolean; expiresAt: number } | null = null;

  private async isAtlasPublic(): Promise<boolean> {
    const now = Date.now();
    if (this.atlasPublicCache && this.atlasPublicCache.expiresAt > now) {
      return this.atlasPublicCache.value;
    }
    try {
      const rows = await this.dataSource.query(
        `SELECT is_public FROM atlas.settings WHERE id = 1`,
      );
      const value = !!rows?.[0]?.is_public;
      this.atlasPublicCache = { value, expiresAt: now + 5_000 };
      return value;
    } catch {
      return false;
    }
  }

  private async isUserActive(userId: string): Promise<boolean> {
    const now = Date.now();
    const cached = this.activeCache.get(userId);
    if (cached && cached.expiresAt > now) return cached.isActive;
    const user = await this.users.findById(userId);
    const isActive = !!user?.isActive;
    this.activeCache.set(userId, { isActive, expiresAt: now + ACTIVE_CACHE_TTL_MS });
    return isActive;
  }
}
