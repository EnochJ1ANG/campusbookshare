import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const ADMIN_PAGE_PREFIXES = ["/admin"];
const STUDENT_PAGE_PREFIXES = ["/account", "/submit-book", "/my-books", "/my-loans"];
const ADMIN_API_PREFIXES = ["/api/admin"];
const STUDENT_API_PREFIXES = [
  "/api/account",
  "/api/appeals",
  "/api/auth/campus-otp",
  "/api/books/submit",
  "/api/my-books",
  "/api/loans/reserve",
  "/api/my-loans",
];
const AUTH_PAGE_PREFIXES = ["/notifications", "/messages"];
const AUTH_API_PREFIXES = ["/api/notifications", "/api/messages"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAdminPage = matchesPrefix(pathname, ADMIN_PAGE_PREFIXES);
  const isStudentPage = matchesPrefix(pathname, STUDENT_PAGE_PREFIXES);
  const isAdminApi = matchesPrefix(pathname, ADMIN_API_PREFIXES);
  const isStudentApi = matchesPrefix(pathname, STUDENT_API_PREFIXES);
  const isAuthPage = matchesPrefix(pathname, AUTH_PAGE_PREFIXES);
  const isAuthApi = matchesPrefix(pathname, AUTH_API_PREFIXES);

  if (
    !isAdminPage &&
    !isStudentPage &&
    !isAdminApi &&
    !isStudentApi &&
    !isAuthPage &&
    !isAuthApi
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (isAdminApi || isStudentApi || isAuthApi) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if ((isAdminPage || isAdminApi) && session.role !== "ADMIN") {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Access denied. Admin privileges required." },
        { status: 403 }
      );
    }
    const redirectUrl = new URL("/account", request.url);
    redirectUrl.searchParams.set("notice", "admin_only");
    return NextResponse.redirect(redirectUrl);
  }

  if ((isStudentPage || isStudentApi) && session.role !== "STUDENT") {
    if (isStudentApi) {
      return NextResponse.json(
        { error: "Access denied. Student account required." },
        { status: 403 }
      );
    }
    const redirectUrl = new URL("/admin", request.url);
    redirectUrl.searchParams.set("notice", "student_only");
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/submit-book/:path*",
    "/my-books/:path*",
    "/my-loans/:path*",
    "/notifications/:path*",
    "/messages/:path*",
    "/api/admin/:path*",
    "/api/account/:path*",
    "/api/appeals/:path*",
    "/api/auth/campus-otp/:path*",
    "/api/books/submit",
    "/api/my-books/:path*",
    "/api/loans/reserve",
    "/api/my-loans/:path*",
    "/api/notifications/:path*",
    "/api/messages/:path*",
  ],
};
