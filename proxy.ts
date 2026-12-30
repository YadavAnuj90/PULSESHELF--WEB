import { NextResponse, type NextRequest } from "next/server";

const ADMIN_ALLOWED_SUBPATHS = [
  "/login",
  "/mfa",
  "/mfa/setup",
  "/accept-invite",
  "/security",
  "/organizations",
  "/users",
  "/staff",
  "/billing",
  "/support",
  "/system",
  "/audit",
];

function extractHostname(hostHeader: string): string {
  return hostHeader.split(":")[0].trim().toLowerCase();
}

function isAdminHost(hostHeader: string): boolean {
  const hostname = extractHostname(hostHeader);
  if (!hostname) return false;
  const configuredAdminHost = process.env.ADMIN_HOST?.split(":")[0].trim().toLowerCase();
  if (configuredAdminHost && hostname === configuredAdminHost) {
    return true;
  }
  return hostname === "admin.localhost" || hostname.startsWith("admin.");
}

function isAllowedAdminSubpath(pathname: string): boolean {
  return ADMIN_ALLOWED_SUBPATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.png" ||
    pathname === "/apple-icon.png" ||
    pathname === "/brand/pulseshelf-logo.png" ||
    pathname === "/brand/pulseshelf-mark-128.png"
  ) {
    return NextResponse.next();
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";

  if (isAdminHost(host)) {
    if (pathname === "/") {
      const target = req.nextUrl.clone();
      target.pathname = "/admin";
      return NextResponse.rewrite(target);
    }

    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return NextResponse.next();
    }

    if (isAllowedAdminSubpath(pathname)) {
      const target = req.nextUrl.clone();
      target.pathname = `/admin${pathname}`;
      return NextResponse.rewrite(target);
    }

    // Customer portal and marketing paths do not exist on admin.<domain>
    return new NextResponse("Not Found", { status: 404 });
  }

  // Non-admin host: in production, block direct /admin access as defense in depth
  if (
    process.env.NODE_ENV === "production" &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/).*)"],
};
