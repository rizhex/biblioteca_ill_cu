import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';
export interface AuthResponseDto {
    accessToken: string;
    user: {
        id: string;
        email: string;
        role: UserRole;
    };
}
