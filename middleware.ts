import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "admin_session";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) {
    const headers = new Headers(req.headers);
    headers.set("x-dh-language", pathname === "/en" || pathname.startsWith("/en/") ? "en" : "de");
    return NextResponse.next({ request: { headers } });
  }
  if (pathname === "/admin") {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/admin", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/", "/en/:path*", "/adopt", "/gutschein/:path*", "/gift-shop/:path*", "/impressum", "/datenschutz"]
};
