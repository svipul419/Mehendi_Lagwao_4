import { NextResponse, type NextRequest } from "next/server";

// Static deployment: the staff area, its APIs and previews need the database, which the public site does not have.
// They answer 404 there instead of failing at runtime. Local development is unaffected.
export function proxy(req: NextRequest) {
  if (process.env.NEXT_PUBLIC_STATIC_SITE === "1" && /^\/(admin|api|preview)(\/|$)/.test(req.nextUrl.pathname)) {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
