import { User, UserRole, UserStatus } from "@prisma/client";

export class Auth {
    id: string;
    name: string;
    email: string;
    password: string;
    phone: string | null;
    emailVerified: Date | null;
    avatar: string | null;
    role: UserRole;
    status: UserStatus;
    createdAt: Date;
    updatedAt: Date;
    resetToken: string | null;
    resetTokenExpiresAt: Date | null;
    refreshTokens?: {
        id: string;
        userAgent: string | null;
        ipAddress: string | null;
        expiresAt: Date;
        userId: string;
    }[];
    cart?: {
        id: string;
        items: {
            id: string;
            quantity: number;
            variantId: string;
        }[];
    };
}
