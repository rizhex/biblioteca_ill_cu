"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const jwt_1 = require("@nestjs/jwt");
const public_decorator_1 = require("../decorators/public.decorator");
const users_service_1 = require("../../application/services/users.service");
const ACTIVE_CACHE_TTL_MS = 60_000;
let JwtAuthGuard = class JwtAuthGuard {
    jwtService;
    reflector;
    users;
    activeCache = new Map();
    constructor(jwtService, reflector, users) {
        this.jwtService = jwtService;
        this.reflector = reflector;
        this.users = users;
    }
    async canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(public_decorator_1.IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) ?? false;
        const req = context.switchToHttp().getRequest();
        const authHeader = req.headers?.authorization;
        if (isPublic) {
            if (authHeader?.startsWith('Bearer ')) {
                const token = authHeader.slice('Bearer '.length).trim();
                if (token) {
                    try {
                        const payload = await this.jwtService.verifyAsync(token);
                        const isActive = await this.isUserActive(payload.sub);
                        if (isActive)
                            req.user = payload;
                    }
                    catch {
                    }
                }
            }
            return true;
        }
        if (!authHeader?.startsWith('Bearer ')) {
            throw new common_1.UnauthorizedException('Falta el token Bearer');
        }
        const token = authHeader.slice('Bearer '.length).trim();
        if (!token)
            throw new common_1.UnauthorizedException('Token vacío');
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(token);
        }
        catch {
            throw new common_1.UnauthorizedException('Token inválido o expirado');
        }
        const isActive = await this.isUserActive(payload.sub);
        if (!isActive)
            throw new common_1.UnauthorizedException('Usuario desactivado');
        req.user = payload;
        return true;
    }
    async isUserActive(userId) {
        const now = Date.now();
        const cached = this.activeCache.get(userId);
        if (cached && cached.expiresAt > now)
            return cached.isActive;
        const user = await this.users.findById(userId);
        const isActive = !!user?.isActive;
        this.activeCache.set(userId, { isActive, expiresAt: now + ACTIVE_CACHE_TTL_MS });
        return isActive;
    }
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        core_1.Reflector,
        users_service_1.UsersService])
], JwtAuthGuard);
//# sourceMappingURL=jwt-auth.guard.js.map