export enum UserRole {
  Admin = 'admin',
  Editor = 'editor',
  Invitado = 'invitado',
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
