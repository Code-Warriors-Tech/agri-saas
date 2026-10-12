/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/farm", destination: "/farms", permanent: true }];
  },
};

export default nextConfig;
