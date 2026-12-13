import { AuthService } from './application/services/auth.service';
import { UsersService } from './application/services/users.service';
import { LoginDto } from './application/dto/login.dto';
import { CreateUserDto } from './application/dto/create-user.dto';
import { ChangePasswordDto } from './application/dto/change-password.dto';
import { UserResponseDto } from './application/dto/user-response.dto';
import { AuthResponseDto } from './application/dto/auth-response.dto';
import type { JwtPayload } from './infrastructure/jwt/jwt-payload.interface';
import { UserRole } from './infrastructure/persistence/typeorm/entities/user.model';
export declare class AuthController {
    private readonly auth;
    private readonly users;
    constructor(auth: AuthService, users: UsersService);
    login(dto: LoginDto): Promise<AuthResponseDto>;
    me(user: JwtPayload): {
        id: string;
        email: string;
        role: UserRole;
    };
    changePassword(user: JwtPayload, dto: ChangePasswordDto): Promise<{
        changed: true;
    }>;
    listUsers(): Promise<UserResponseDto[]>;
    createUser(dto: CreateUserDto): Promise<UserResponseDto>;
    toggleActive(id: string): Promise<UserResponseDto>;
}
