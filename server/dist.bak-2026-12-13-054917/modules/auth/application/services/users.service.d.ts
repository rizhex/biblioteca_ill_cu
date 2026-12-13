import { Repository } from 'typeorm';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';
export declare class UsersService {
    private readonly repo;
    constructor(repo: Repository<UserEntity>);
    findByEmail(email: string): Promise<UserEntity | null>;
    findById(id: string): Promise<UserEntity | null>;
    create(dto: CreateUserDto): Promise<UserResponseDto>;
    list(): Promise<UserResponseDto[]>;
    toggleActive(id: string): Promise<UserResponseDto>;
    changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;
    private toDto;
}
