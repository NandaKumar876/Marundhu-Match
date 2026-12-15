import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
const config: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((v) => v || [])
    .filter((v) => v.family === "IPv4" && !v.internal)
    .map((v) => v.address),
};
export default config;
