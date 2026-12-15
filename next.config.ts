import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // 한 번 본 탭은 30초 동안 다시 받지 않고 바로 보여줌 (글 쓰기 · 수정 · 삭제 뒤에는 새로 받음)
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
