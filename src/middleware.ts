import { NextResponse, type NextRequest } from "next/server";

// Sin sesión, todo redirige al login. Los permisos finos (qué rol ve qué)
// se controlan en cada página y en la capa de datos.
export function middleware(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get("demo_user")?.value);
  const isLogin = req.nextUrl.pathname.startsWith("/login");
  if (!hasSession && !isLogin) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|.*\\..*).*)"],
};
