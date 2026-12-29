import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isAuthPage = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)"]);
const isPublicRoute = createRouteMatcher([
  "/",
  "/home",
  "/social-share",
  "/image-compress",
  "/video-upload",
  "/share(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
]);

const isPublicApiRoute = createRouteMatcher([
  "/api/image-upload",
  "/api/shared/(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const { pathname } = new URL(req.url);
  const isApiRequest = pathname.startsWith("/api");

  if (userId && isAuthPage(req)) {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  if (!userId) {
    if (isApiRequest && !isPublicApiRoute(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isApiRequest && !isPublicRoute(req)) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};