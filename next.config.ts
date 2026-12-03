import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El backup de Configuración se sube con una server action.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
