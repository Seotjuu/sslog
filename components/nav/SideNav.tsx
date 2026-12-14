"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { sectionOf, tabs } from "./nav-config";

export function SideNavLinks({ groupId }: { groupId: string | null }) {
  const section = sectionOf(usePathname());
  return (
    <nav aria-label="메인 메뉴" className="flex flex-col gap-1">
      {tabs(groupId).map((t) => {
        const on = t.key === section;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex h-[46px] items-center gap-3 rounded-xl px-3.5 text-[15px] no-underline ${on ? "bg-accent-tint font-bold text-accent-text" : "font-medium text-fg-2 hover:bg-surface-2"}`}
          >
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
