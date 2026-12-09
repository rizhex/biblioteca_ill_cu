import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../persistence/typeorm/entities/user.model';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
