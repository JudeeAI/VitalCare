/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["*.e2b.app"],
  experimental: {
    externalDir: true,
  },
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
