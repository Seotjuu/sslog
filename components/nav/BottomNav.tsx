"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { sectionOf, subOptions, tabs } from "./nav-config";

/** 토스 스타일 하단 바: 홈에서는 탭 4개, 다른 탭에서는 왼쪽 뒤로가기 + 그 탭의 옵션 */
export function BottomNav({ groupId }: { groupId: string | null }) {
  const path = usePathname();
  const query = useSearchParams();
  const section = sectionOf(path);
  const items = tabs(groupId);

  // 계획 상세 · 작성 화면은 상단 뒤로가기만 (하단 바 숨김)
  if (path.includes("/plans/") || path.startsWith("/me/settings") || path.startsWith("/me/withdraw")) return null;

  if (section === "home") {
    return (
      <nav aria-label="메인 메뉴" className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex h-16 max-w-[448px] items-center gap-1 rounded-full border border-line bg-surface px-[7px] shadow-sl lg:hidden">
        {items.map((t) => {
          const on = t.key === "home";
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] no-underline ${on ? "bg-accent-tint font-bold text-accent-text" : "font-medium text-fg-3"}`}
            >
              <Icon name={t.icon} size={22} />
              {t.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  const options = subOptions(section, groupId);
  const home = items[0].href;
  return (
    <div className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-[448px] items-center gap-2 lg:hidden">
      <Link href={home} aria-label="홈으로" className="flex size-16 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-fg shadow-sl">
        <Icon name="back" size={24} stroke={2.2} />
      </Link>
      <nav aria-label="탭 옵션" className="flex h-16 grow items-center gap-1 rounded-full border border-line bg-surface px-[7px] shadow-sl">
        {options.map((o) => {
          const on = o.match(path, query);
          return (
            <Link
              key={o.label}
              href={o.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-[50px] flex-1 items-center justify-center rounded-full text-[13px] no-underline ${on ? "bg-accent font-bold text-on-accent" : "font-medium text-fg-2"}`}
            >
              {o.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
