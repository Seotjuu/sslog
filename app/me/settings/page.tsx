import type { Metadata } from "next";
import Link from "next/link";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Icon, type IconName } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "설정" };

const GROUPS: { title: string; items: { label: string; sub: string; icon: IconName; href: string }[] }[] = [
  {
    title: "의견 보내기",
    items: [
      { label: "피드백 보내기", sub: "불편한 점이나 바라는 기능을 알려주세요 (곧 열려요)", icon: "message", href: "#" },
      { label: "SSLOG 평가하기", sub: "앱 출시 후 열려요", icon: "star", href: "#" },
    ],
  },
  {
    title: "약관 및 정책",
    items: [
      { label: "이용약관", sub: "서비스 이용 규칙", icon: "doc", href: "/terms" },
      { label: "개인정보처리방침", sub: "카카오 로그인 정보 · 사진 보관 방식", icon: "shield", href: "/privacy" },
    ],
  },
];

export default function SettingsPage() {
  return (
    <Page>
      <TopBar title="설정" back="/me" />
      {GROUPS.map((g) => (
        <section key={g.title} className="flex flex-col gap-2">
          <h2 className="m-0 px-1 text-[13px] font-bold text-fg-2">{g.title}</h2>
          <nav aria-label={g.title} className="flex flex-col rounded-[18px] bg-surface py-1">
            {g.items.map((m) => (
              <Link key={m.label} href={m.href} className="flex min-h-14 items-center gap-3.5 px-4 py-2 text-fg no-underline">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-2"><Icon name={m.icon} size={19} /></span>
                <span className="flex grow flex-col gap-px">
                  <span className="text-[15px] font-medium">{m.label}</span>
                  <span className="text-xs text-fg-3">{m.sub}</span>
                </span>
                <Icon name="next" size={16} className="text-fg-3" />
              </Link>
            ))}
          </nav>
        </section>
      ))}
      <div className="mt-8 flex flex-col items-center gap-3">
        <Link href="/me/withdraw" className="flex min-h-11 items-center px-4 text-[13px] font-medium text-fg-3 underline underline-offset-[3px]">탈퇴하기</Link>
        <p className="m-0 text-center text-xs leading-relaxed text-fg-3">SSLOG 버전 0.2.0<br />© 2026 SSLOG</p>
      </div>
    </Page>
  );
}
