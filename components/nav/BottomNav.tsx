"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { sectionOf, subOptions, tabs } from "./nav-config";

/** 누르는 즉시 표시가 움직이도록: 이동이 끝나기 전까지 누른 칸을 먼저 보여줌 */
function useOptimisticIndex(actual: number) {
  const path = usePathname() + "?" + useSearchParams().toString();
  const [pending, setPending] = useState<{ from: string; index: number } | null>(null);
  const index = pending && pending.from === path ? pending.index : actual;
  return [index, (i: number) => setPending({ from: path, index: i })] as const;
}

/** 토스 스타일 하단 바: 홈에서는 탭 4개, 다른 탭에서는 왼쪽 뒤로가기 + 그 탭의 옵션 */
export function BottomNav({ groupId }: { groupId: string | null }) {
  const path = usePathname();
  const query = useSearchParams();
  const section = sectionOf(path);
  const items = tabs(groupId);
  const options = subOptions(section, groupId);
  const actualSub = Math.max(0, options.findIndex((o) => o.match(path, query)));
  const [subIndex, pressSub] = useOptimisticIndex(actualSub);
  const [tabIndex, pressTab] = useOptimisticIndex(0);

  // 계획 상세 · 작성 화면은 상단 뒤로가기만 (하단 바 숨김)
  if (path.includes("/plans/") || path.startsWith("/me/settings") || path.startsWith("/me/withdraw")) return null;

  const bar = "fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto max-w-[448px] lg:hidden";

  if (section === "home") {
    return (
      <nav aria-label="메인 메뉴" className={`${bar} sl-fade flex h-16 items-center rounded-full border border-line bg-surface px-[7px] shadow-sl`}>
        <span
          aria-hidden="true"
          className="sl-indicator absolute left-[7px] top-[6px] h-[50px] rounded-full bg-accent-tint"
          style={{ width: `calc((100% - 14px) / ${items.length})`, transform: `translateX(${tabIndex * 100}%)` }}
        />
        {items.map((t, i) => {
          const on = i === tabIndex;
          return (
            <Link
              key={t.key}
              href={t.href}
              onClick={() => pressTab(i)}
              aria-current={t.key === "home" ? "page" : undefined}
              className={`relative flex h-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] no-underline transition-colors duration-300 ${on ? "font-bold text-accent-text" : "font-medium text-fg-3"}`}
            >
              <Icon name={t.icon} size={22} />
              {t.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  const home = items[0].href;
  return (
    <div className={`${bar} flex items-center gap-2`}>
      <Link href={home} aria-label="홈으로" className="sl-pop flex size-16 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-fg shadow-sl">
        <Icon name="back" size={24} stroke={2.2} />
      </Link>
      <nav aria-label="탭 옵션" className="sl-slide-in relative flex h-16 grow items-center rounded-full border border-line bg-surface px-[7px] shadow-sl">
        <span
          aria-hidden="true"
          className="sl-indicator absolute left-[7px] top-[6px] h-[50px] rounded-full bg-accent"
          style={{ width: `calc((100% - 14px) / ${options.length})`, transform: `translateX(${subIndex * 100}%)` }}
        />
        {options.map((o, i) => {
          const on = i === subIndex;
          return (
            <Link
              key={o.label}
              href={o.href}
              onClick={() => pressSub(i)}
              aria-current={o.match(path, query) ? "page" : undefined}
              className={`relative flex h-[50px] flex-1 items-center justify-center rounded-full text-[13px] no-underline transition-colors duration-300 ${on ? "font-bold text-on-accent" : "font-medium text-fg-2"}`}
            >
              {o.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
