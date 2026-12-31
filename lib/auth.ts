import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import type { StaffRole } from "@/types/next-auth";

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12, // 12-hour staff shift session
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    Credentials({
      name: "Staff Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            role: true,
            active: true,
          },
        });

        if (!user || !user.active) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as StaffRole,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (
        session.user &&
        typeof token.id === "string" &&
        (token.role === "admin" || token.role === "receptionist")
      ) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
});

export interface AuthorizedStaff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
}

/**
 * Server-side authorization check for admin/staff API Route Handlers.
 * Also re-checks DB active status & role so revoked accounts lose access immediately.
 */
export async function requireStaff(
  allowedRoles: StaffRole[] = ["admin", "receptionist"]
): Promise<
  | { ok: true; user: AuthorizedStaff }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, active: true },
  });

  if (!dbUser || !dbUser.active) {
    return { ok: false, status: 401, error: "Session is no longer valid." };
  }

  if (!allowedRoles.includes(dbUser.role as StaffRole)) {
    return { ok: false, status: 403, error: "Insufficient permissions." };
  }

  return {
    ok: true,
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role as StaffRole,
    },
  };
}
