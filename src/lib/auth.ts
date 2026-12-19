import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session";

export interface AuthUser {
  id: string;
  name: string;
  matricNo: string;
  email: string;
  role: Role;
  creditScore: number;
  isCampusVerified: boolean;
  campusVerifiedAt: Date | null;
  usmSchool: string | null;
  major: string | null;
  favoriteGenres: string | null;
  readingBio: string | null;
  noShowCount60d: number;
  restrictedUntil: Date | null;
  isRestrictedList: boolean;
  restrictionReason: string | null;
  createdAt: Date;
}

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  matricNo: true,
  email: true,
  role: true,
  creditScore: true,
  isCampusVerified: true,
  campusVerifiedAt: true,
  usmSchool: true,
  major: true,
  favoriteGenres: true,
  readingBio: true,
  noShowCount60d: true,
  restrictedUntil: true,
  isRestrictedList: true,
  restrictionReason: true,
  createdAt: true,
} as const;

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: USER_SAFE_SELECT,
  });

  return user ?? null;
}

export async function setSessionCookie(user: {
  id: string;
  role: Role;
  email: string;
  name: string;
  matricNo: string;
}) {
  const token = await signSessionToken({
    sub: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    matricNo: user.matricNo,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function requireApiAuth(
  allowedRole?: Role
): Promise<{ user: AuthUser; response?: never } | { user?: never; response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  if (allowedRole && user.role !== allowedRole) {
    return {
      response: NextResponse.json(
        { error: `Access denied. This action requires ${allowedRole} privileges.` },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export async function requirePageAuth(
  allowedRole: Role,
  currentPath: string
): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  }
  if (user.role !== allowedRole) {
    if (allowedRole === "ADMIN") {
      redirect("/account?notice=admin_only");
    }
    redirect("/admin?notice=student_only");
  }
  return user;
}
