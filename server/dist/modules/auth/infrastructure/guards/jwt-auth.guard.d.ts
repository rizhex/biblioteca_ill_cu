import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../../application/services/users.service';
export declare class JwtAuthGuard implements CanActivate {
    private readonly jwtService;
    private readonly reflector;
    private readonly users;
    private readonly activeCache;
    constructor(jwtService: JwtService, reflector: Reflector, users: UsersService);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private isUserActive;
}
