import type { DefaultSession } from "next-auth";

export type StaffRole = "admin" | "receptionist";

declare module "next-auth" {
  interface User {
    id: string;
    role: StaffRole;
  }

  interface Session {
    user: {
      id: string;
      role: StaffRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: StaffRole;
  }
}
