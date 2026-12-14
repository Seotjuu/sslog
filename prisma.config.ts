import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // 마이그레이션은 풀링 없는 직접 연결이 안전 (Neon 등에서 제공). 없으면 DATABASE_URL 사용
  datasource: { url: process.env.DATABASE_URL_UNPOOLED || env("DATABASE_URL") },
});
