export declare enum UserRole {
    Admin = "admin",
    Editor = "editor"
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
