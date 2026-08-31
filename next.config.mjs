/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "api.dicebear.com" },
    ],
  },
  // PGlite membawa WASM + fs — jangan di-bundle webpack, biarkan Node yang load
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-tools"],
  // Mutlak: jangan prerender halaman yang butuh DB — WASM PGlite abort di Windows saat collect page data
  experimental: { serverActions: { allowedOrigins: ["*"] } },
  webpack: (config) => {
    config.experiments = { ...config.experiments, asyncWebAssembly: true, layers: true };
    return config;
  },
};
export default nextConfig;
