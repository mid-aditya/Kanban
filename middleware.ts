export { default } from "next-auth/middleware";
export const config = { matcher: ["/boards/:path*", "/b/:path*", "/w/:path*"] };
