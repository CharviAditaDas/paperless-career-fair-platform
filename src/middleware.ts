import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * Edge pre-filter only. It keeps signed-out traffic off application routes so
 * pages never render a flash of protected chrome — but authorization is
 * enforced again server-side in every page and route handler, because a
 * middleware check alone is not an access-control boundary.
 */

const SESSION_COOKIE = "cfp_session";

const ROLE_PREFIXES: { prefix: string; roles: string[] }[] = [
  { prefix: "/student", roles: ["STUDENT"] },
  { prefix: "/recruiter", roles: ["RECRUITER"] },
  { prefix: "/admin", roles: ["ADMIN", "COORDINATOR"] },
  { prefix: "/desk", roles: ["VOLUNTEER", "COORDINATOR", "ADMIN"] },
];

const PROTECTED = ["/student", "/recruiter", "/admin", "/desk", "/account"];

async function readRole(token: string): Promise<string | null> {
  try {
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
    const { payload } = await jwtVerify(token, secret, { issuer: "paperless-career-fair" });
    return (payload as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const role = token ? await readRole(token) : null;

  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  const rule = ROLE_PREFIXES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  if (rule && !rule.roles.includes(role)) {
    const url = req.nextUrl.clone();
    url.pathname = "/denied";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/student/:path*", "/recruiter/:path*", "/admin/:path*", "/desk/:path*", "/account/:path*"],
};
