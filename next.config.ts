/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["lh3.googleusercontent.com"], // ✅ allow Google profile pics
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lglduerugzobbwoziiff.supabase.co", // ✅ allow Supabase storage images
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

module.exports = nextConfig;
