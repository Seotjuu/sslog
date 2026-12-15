import type { Metadata, Viewport } from "next";
import { Fredoka, Noto_Sans_KR } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/session";
import { THEME_COOKIE, themeClass } from "@/lib/themes";
import "./globals.css";

const noto = Noto_Sans_KR({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-noto", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fredoka", display: "swap" });

const SITE_NAME = "sslog";
const TAGLINE = "우리끼리 쓰는 일정 · 추억 기록장";
const DESCRIPTION = "약속부터 추억까지, 우리 그룹만의 공간. 친구들과 계획을 세우고 사진 · 영상으로 추억을 남겨요.";
// 링크 미리보기 이미지 주소를 만들 기준 (운영 주소, 없으면 로컬)
const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT ?? 3000}`;

const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, type: "image/png", alt: `${SITE_NAME} · ${TAGLINE}` };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} · ${TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["그룹 일정", "약속", "추억", "사진 공유", "친구", "모임", "기록장"],
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // 카카오톡 · 슬랙 · 문자 등 링크 미리보기. 사진은 쿼리 없는 고정 주소(public/og.png)로 둬야 카카오 스크랩이 안정적
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ko_KR",
    url: "/",
    title: `${SITE_NAME} · ${TAGLINE}`,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: `${SITE_NAME} · ${TAGLINE}`, description: DESCRIPTION, images: [OG_IMAGE] },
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
