import type { NextConfig } from "next";

// GitHub Pages 주소가 https://<계정>.github.io/python-exam-demo/ 이므로 하위 경로를 붙인다.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
};

export default nextConfig;
