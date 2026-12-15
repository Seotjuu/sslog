"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { sectionOf, tabs } from "./nav-config";

/** 메인 화면이면 하단 바 표시 (계획 · 작성 · 설정 같은 하위 화면은 상단 뒤로가기만) */
function isMainScreen(path: string) {
  return path === "/me" || /^\/g\/[^/]+(\/(archive|manage))?\/?$/.test(path);
}

/** 토스 스타일 하단 바: 메인 화면 4개(홈 · 추억 · 그룹 · 프로필)에서 늘 보임 */
export function BottomNav({ groupId }: { groupId: string | null }) {
  const path = usePathname();
  // 누르는 즉시 표시가 움직이도록: 이동이 끝나기 전까지 누른 칸을 먼저 보여줌
  const [pending, setPending] = useState<{ from: string; index: number } | null>(null);
  const items = tabs(groupId);
  const actual = Math.max(0, items.findIndex((t) => t.key === sectionOf(path)));
  const index = pending && pending.from === path ? pending.index : actual;

  if (!isMainScreen(path)) return null;

  return (
    <nav
      aria-label="메인 메뉴"
      className="sl-fade fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex h-16 max-w-[448px] items-center rounded-full border border-line bg-surface px-[7px] shadow-sl lg:hidden"
    >
      <span
        aria-hidden="true"
        className="sl-indicator absolute left-[7px] top-[6px] h-[50px] rounded-full bg-accent-tint"
        style={{ width: `calc((100% - 14px) / ${items.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {items.map((t, i) => {
        const on = i === index;
        return (
          <Link
            key={t.key}
            href={t.href}
            onClick={() => setPending({ from: path, index: i })}
            aria-current={i === actual ? "page" : undefined}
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
