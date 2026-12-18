import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        {key:"Referrer-Policy",value:"no-referrer"},
        {key:"X-Content-Type-Options",value:"nosniff"},
        {key:"X-Frame-Options",value:"DENY"},
        {key:"Content-Security-Policy",value:"base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'"},
        {key:"Permissions-Policy",value:"camera=(self), microphone=(), geolocation=()"},
      ]
    }];
  },
  devIndicators: false,
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((v) => v || [])
    .filter((v) => v.family === "IPv4" && !v.internal)
    .map((v) => v.address),
};
export default config;
