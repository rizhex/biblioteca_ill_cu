import { JwtService } from '@nestjs/jwt';
import { UsersService } from './users.service';
import { LoginDto } from '../dto/login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
export declare class AuthService {
    private readonly users;
    private readonly jwt;
    constructor(users: UsersService, jwt: JwtService);
    login(dto: LoginDto): Promise<AuthResponseDto>;
}
