"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

/** + 버튼: 계획 만들기 / 추억 올리기 중 고르기. 폰은 떠 있는 버튼, 데스크탑은 헤더 버튼 */
export function NewPostMenu({ groupId, variant }: { groupId: string; variant: "fab" | "button" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const g = `/g/${groupId}`;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const options: { href: string; icon: IconName; label: string; sub: string }[] = [
    { href: `${g}/plans/new`, icon: "calendar", label: "계획 만들기", sub: "약속 날짜 · 준비물 · 공지" },
    { href: `${g}/memories/new`, icon: "camera", label: "추억 올리기", sub: "계획 없이 사진 · 영상 · 한 줄" },
  ];

  const menu = open && (
    <div
      role="menu"
      className={`sl-up absolute z-30 flex w-[260px] flex-col rounded-[20px] border border-line bg-surface p-1.5 shadow-sl ${variant === "fab" ? "bottom-[68px] right-0" : "right-0 top-[54px]"}`}
    >
      {options.map((o) => (
        <Link key={o.href} href={o.href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-fg no-underline hover:bg-surface-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-text"><Icon name={o.icon} size={20} /></span>
          <span className="flex flex-col">
            <span className="text-[15px] font-bold">{o.label}</span>
            <span className="text-xs text-fg-2">{o.sub}</span>
          </span>
        </Link>
      ))}
    </div>
  );

  if (variant === "fab") {
    return (
      <div ref={box} className="fixed bottom-[calc(max(16px,env(safe-area-inset-bottom))+80px)] right-5 z-20 lg:hidden">
        {menu}
        <button
          type="button"
          aria-label={open ? "닫기" : "새로 만들기"}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="shadow-accent flex size-14 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent"
        >
          <Icon name="plus" size={24} stroke={2.4} className={`transition-transform duration-300 ${open ? "rotate-45" : ""}`} />
        </button>
      </div>
    );
  }

  return (
    <div ref={box} className="relative hidden lg:block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-[46px] cursor-pointer items-center gap-1.5 rounded-xl bg-accent px-4 text-[15px] font-bold text-on-accent"
      >
        <Icon name="plus" size={18} className={`transition-transform duration-300 ${open ? "rotate-45" : ""}`} />새로 만들기
      </button>
      {menu}
    </div>
  );
}
