import type { Metadata, Viewport } from "next";
import { Fredoka, Noto_Sans_KR } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/session";
import { DESCRIPTION, shareMeta, SITE_NAME, SITE_URL } from "@/lib/site";
import { THEME_COOKIE, themeClass } from "@/lib/themes";
import "./globals.css";

const noto = Noto_Sans_KR({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-noto", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fredoka", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // 기본 주소로 공유하면 "SSLOG", 각 화면은 "화면 이름 · SSLOG"
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["그룹 일정", "약속", "추억", "사진 공유", "친구", "모임", "기록장"],
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // 카카오톡 · 슬랙 · 문자 등 링크 미리보기
  ...shareMeta(SITE_NAME),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const theme = user?.theme ?? (await cookies()).get(THEME_COOKIE)?.value;
  return (
    <html lang="ko" className={`${themeClass(theme)} ${noto.variable} ${fredoka.variable}`}>
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">{children}</body>
    </html>
  );
}
