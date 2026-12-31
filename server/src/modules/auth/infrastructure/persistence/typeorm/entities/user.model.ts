export enum UserRole {
  Admin = 'admin',
  Editor = 'editor',
  Invitado = 'invitado',
  SuperAdmin = 'super_admin',
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  project: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
