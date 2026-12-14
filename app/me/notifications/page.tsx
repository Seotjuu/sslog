import type { Metadata } from "next";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "알림" };

export default function NotificationsPage() {
  return (
    <Page>
      <TopBar title="알림" back="/me" />
      <section className="flex flex-col items-center gap-3 rounded-[18px] bg-surface px-5 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-[20px] bg-accent-tint text-accent-text"><Icon name="bell" size={30} /></span>
        <h2 className="m-0 text-lg font-black">당일 알림은 곧 열려요</h2>
        <p className="m-0 text-sm leading-relaxed text-fg-2">약속 날 정한 시간에 &quot;오늘 ~ 일정이 있어요&quot; 알림을 보내 드릴게요.<br />계획마다 알림 시각은 계획 만들기 화면에서 정할 수 있어요.</p>
      </section>
    </Page>
  );
}
