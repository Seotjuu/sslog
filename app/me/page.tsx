import type { Metadata } from "next";
import Link from "next/link";
import { logout, resetToKakao } from "@/app/actions/me";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Avatar } from "@/components/ui/Brand";
import { Icon, type IconName } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requireUser } from "@/lib/session";
import { THEMES } from "@/lib/themes";
import { NameForm } from "./NameForm";

export const metadata: Metadata = { title: "프로필" };

export default async function ProfilePage() {
  const user = await requireUser();
  const theme = user.theme === "auto" ? "시스템 따라가기" : THEMES.find((t) => t.id === user.theme)?.label ?? "화이트";
  const edited = user.nameEdited || user.imageEdited;

  const menu: { label: string; value: string; href: string; icon: IconName }[] = [
    { label: "테마", value: theme, href: "/me/theme", icon: "palette" },
    { label: "알림", value: "곧 열려요", href: "/me/notifications", icon: "bell" },
  ];

  return (
    <Page>
      <TopBar
        title="프로필"
        right={<Link href="/me/settings" aria-label="설정" className="flex size-11 items-center justify-center text-fg"><Icon name="gear" size={24} stroke={1.9} /></Link>}
      />

      <section className="flex items-center gap-4 rounded-[18px] bg-surface p-[18px]">
        <Avatar name={user.name} image={user.image} id={user.id} size={80} />
        <div className="flex min-w-0 grow flex-col gap-1.5">
          <NameForm name={user.name ?? ""} />
          <span className="flex items-center gap-1.5 text-xs text-fg-2">
            <span className="flex size-[18px] items-center justify-center rounded-full bg-[#FEE500]"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.5 2 10.8c0 2.8 1.9 5.2 4.7 6.6l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.5 10-7.9S17.5 3 12 3z" fill="#191919" /></svg></span>
            카카오 계정 연결됨
          </span>
          {edited && (
            <form action={resetToKakao}>
              <SubmitButton className="p-0 text-xs text-accent-text underline">카카오 이름으로 되돌리기</SubmitButton>
            </form>
          )}
        </div>
      </section>

      <p className="m-0 px-1 text-xs leading-relaxed text-fg-2">처음엔 카카오톡 이름으로 시작해요. 바꾸면 그룹 친구들에게 이 이름으로 보여요.</p>

      <nav aria-label="프로필 메뉴" className="flex flex-col rounded-[18px] bg-surface py-1">
        {menu.map((m) => (
          <Link key={m.label} href={m.href} className="flex min-h-14 items-center gap-3.5 px-4 text-fg no-underline">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-surface-2"><Icon name={m.icon} size={19} /></span>
            <span className="grow text-[15px] font-medium">{m.label}</span>
            <span className="text-[13px] text-fg-2">{m.value}</span>
            <Icon name="next" size={16} className="text-fg-3" />
          </Link>
        ))}
        <form action={logout}>
          <SubmitButton className="flex min-h-14 w-full items-center gap-3.5 px-4 text-left text-fg">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-surface-2"><Icon name="logout" size={19} /></span>
            <span className="grow text-[15px] font-medium">로그아웃</span>
          </SubmitButton>
        </form>
      </nav>
    </Page>
  );
}
