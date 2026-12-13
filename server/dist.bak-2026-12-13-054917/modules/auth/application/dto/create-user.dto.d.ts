import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';
export declare class CreateUserDto {
    email: string;
    password: string;
    role: UserRole;
}
