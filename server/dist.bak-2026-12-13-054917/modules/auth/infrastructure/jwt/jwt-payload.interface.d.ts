import { UserRole } from '../persistence/typeorm/entities/user.model';
export interface JwtPayload {
    sub: string;
    email: string;
    role: UserRole;
}
