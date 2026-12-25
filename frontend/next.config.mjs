/** @type {import('next').NextConfig} */
const nextConfig = {
  // The proxy: the browser only talks to localhost:3001.
  // Next.js forwards anything that starts with /api to the backend on port 3000.
  // Result: cookies are same-origin, so no CORS headaches and no cookie problems.
  async rewrites() {
    const backend = process.env.BACKEND_URL || "http://localhost:3000";
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};

export default nextConfig;
