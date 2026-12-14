"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { sectionOf, tabs } from "./nav-config";

const ROW = 46;
const GAP = 4;

export function SideNavLinks({ groupId }: { groupId: string | null }) {
  const path = usePathname();
  const items = tabs(groupId);
  const actual = items.findIndex((t) => t.key === sectionOf(path));
  // 누르는 즉시 표시가 미끄러지도록
  const [pending, setPending] = useState<{ from: string; index: number } | null>(null);
  const index = pending && pending.from === path ? pending.index : actual;

  return (
    <nav aria-label="메인 메뉴" className="relative flex flex-col" style={{ gap: GAP }}>
      <span
        aria-hidden="true"
        className="sl-indicator absolute inset-x-0 top-0 rounded-xl bg-accent-tint"
        style={{ height: ROW, transform: `translateY(${index * (ROW + GAP)}px)` }}
      />
      {items.map((t, i) => {
        const on = i === index;
        return (
          <Link
            key={t.key}
            href={t.href}
            onClick={() => setPending({ from: path, index: i })}
            aria-current={i === actual ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-xl px-3.5 text-[15px] no-underline transition-colors duration-300 ${on ? "font-bold text-accent-text" : "font-medium text-fg-2 hover:bg-surface-2/60"}`}
            style={{ height: ROW }}
          >
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
