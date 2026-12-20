import { NextResponse, type NextRequest } from "next/server";

// Old share links were made at the root: /?c=GB&city=London and
// /?p=CA|Toronto. The app lives at /app now, so send those links
// there with the query kept exactly as it arrived.
const SHARE_PARAMS = ["c", "city", "p", "yc", "ycity", "label"];

export function middleware(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  if (SHARE_PARAMS.some((key) => searchParams.has(key))) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
