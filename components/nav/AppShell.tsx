import Link from "next/link";
import { Suspense } from "react";
import { Avatar, LogoMark, tint, Wordmark } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { ROLE_LABEL } from "@/lib/roles";
import type { Role } from "@/lib/generated/prisma/enums";
import { BottomNav } from "./BottomNav";
import { SideNavLinks } from "./SideNav";

type Props = {
  group: { id: string; name: string; memberCount: number } | null;
  user: { id: string; name: string | null; image: string | null };
  role: Role | null;
  children: React.ReactNode;
};

/** 폰: 하단 둥근 탭 바 · 데스크탑(1024px+): 왼쪽 메뉴 */
export function AppShell({ group, user, role, children }: Props) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-1.5 text-fg no-underline">
          <LogoMark size={34} />
          <Wordmark className="text-[26px]" />
        </Link>
        {group ? (
          <Link href="/groups" className="flex items-center gap-2.5 rounded-2xl border border-line bg-bg px-3 py-2.5 text-fg no-underline">
            <span className={`flex size-[34px] items-center justify-center rounded-[10px] text-sm font-black text-fg ${tint(group.id)}`}>{group.name.charAt(0)}</span>
            <span className="flex grow flex-col">
              <span className="text-sm font-bold">{group.name}</span>
              <span className="text-xs text-fg-2">멤버 {group.memberCount}명 · 그룹 바꾸기</span>
            </span>
            <Icon name="down" size={16} />
          </Link>
        ) : (
          <Link href="/groups" className="rounded-2xl border border-line bg-bg px-3 py-3 text-sm font-bold text-fg no-underline">그룹 고르기</Link>
        )}
        <SideNavLinks groupId={group?.id ?? null} />
        <div className="mt-auto flex flex-col gap-2 rounded-2xl border border-line bg-bg p-3.5">
          <span className="flex items-center gap-2 text-[13px] font-bold"><Icon name="phone" size={18} />iOS 앱 출시 준비 중</span>
          <span className="text-xs leading-relaxed text-fg-2">심사가 끝나기 전까지는 웹에서 그대로 써 주세요. 홈 화면에 추가하면 앱처럼 열려요.</span>
        </div>
        <div className="flex items-center gap-2.5 px-1.5">
          <Avatar name={user.name} image={user.image} id={user.id} size={34} />
          <span className="flex grow flex-col">
            <span className="text-sm font-bold">{user.name}</span>
            {role && <span className="text-xs text-fg-2">{ROLE_LABEL[role]}</span>}
          </span>
          <Link href="/me/settings" aria-label="설정" className="flex size-10 items-center justify-center rounded-[10px] text-fg-2"><Icon name="gear" /></Link>
        </div>
      </aside>

      <div className="min-w-0 grow">
        {children}
        <Suspense>
          <BottomNav groupId={group?.id ?? null} />
        </Suspense>
      </div>
    </div>
  );
}

/** 각 화면 본문 컨테이너: 폰은 하단 바만큼 아래 여백 */
export function Page({ children, wide = false, className = "" }: { children: React.ReactNode; wide?: boolean; className?: string }) {
  return (
    <main className={`mx-auto flex w-full flex-col gap-4 px-5 pb-32 pt-5 lg:gap-6 lg:px-10 lg:pb-12 lg:pt-8 ${wide ? "max-w-[1120px]" : "max-w-[720px]"} ${className}`}>
      {children}
    </main>
  );
}

export function TopBar({ title, back, right }: { title: string; back?: string; right?: React.ReactNode }) {
  return (
    <div className="-mx-2 flex h-12 items-center gap-1">
      {back && (
        <Link href={back} aria-label="뒤로" className="flex size-11 items-center justify-center text-fg"><Icon name="back" size={22} stroke={2.2} /></Link>
      )}
      <h1 className={`m-0 grow font-bold ${back ? "text-lg" : "px-2 text-[22px] font-black"}`}>{title}</h1>
      {right}
    </div>
  );
}
