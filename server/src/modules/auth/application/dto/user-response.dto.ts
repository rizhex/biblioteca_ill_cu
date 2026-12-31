import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';

export interface UserResponseDto {
  id: string;
  email: string;
  role: UserRole;
  project: string | null;
  isActive: boolean;
}
