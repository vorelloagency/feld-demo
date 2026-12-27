import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false, // `next dev` no agrega archivos al repositorio
  async headers() {
    return [
      {
        // El nombre de cada archivo lleva un sello de su contenido.
        source: "/renders/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
