import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export async function proxy(request: NextRequest) {
  // Only the dedicated offline demo bypasses Supabase. Live routes and APIs do not.
  const path = request.nextUrl.pathname;
  if (path === "/demo/workbench" || path.startsWith("/demo/workbench/")) {
    return NextResponse.next();
  }
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
