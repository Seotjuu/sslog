import type { Metadata, Viewport } from "next";
import { Fredoka, Noto_Sans_KR } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/session";
import { THEME_COOKIE, themeClass } from "@/lib/themes";
import "./globals.css";

const noto = Noto_Sans_KR({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-noto", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fredoka", display: "swap" });

export const metadata: Metadata = {
  title: { default: "sslog", template: "%s · sslog" },
  description: "우리끼리 쓰는 일정 · 추억 기록장",
  applicationName: "sslog",
  appleWebApp: { capable: true, title: "sslog", statusBarStyle: "default" },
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
