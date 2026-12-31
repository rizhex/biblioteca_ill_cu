import { UserRole } from '../persistence/typeorm/entities/user.model';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
  project?: string | null;
}
