"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteHistory, togglePin } from "@/app/actions/histories";
import { Icon, type IconName } from "@/components/ui/Icon";

type Props = { historyId: string; pinned: boolean; editHref: string | null; canDelete: boolean };

/** 게시물 ⋮ 메뉴: 수정(올린 사람) · 고정(누구나, 그룹당 3개) · 삭제(올린 사람 · 그룹장) */
export function HistoryMenu({ historyId, pinned, editHref, canDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const run = (fn: () => Promise<{ error?: string }>) => {
    setOpen(false);
    start(async () => {
      const r = await fn();
      if (r.error) window.alert(r.error);
    });
  };

  const row = "flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-medium text-fg no-underline hover:bg-surface-2";
  const icon = (name: IconName) => <Icon name={name} size={18} className="text-fg-2" />;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label="게시물 메뉴"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={pending}
        onClick={() => setOpen((v) => !v)}
        className="flex size-9 cursor-pointer items-center justify-center rounded-full text-fg-2 disabled:opacity-50"
      >
        <Icon name="more" size={22} stroke={3} />
      </button>
      {open && (
        <div role="menu" className="sl-up absolute right-0 top-10 z-20 flex w-44 flex-col rounded-2xl border border-line bg-surface p-1.5 shadow-sl">
          {editHref && (
            <Link href={editHref} role="menuitem" className={row} onClick={() => setOpen(false)}>{icon("edit")}수정</Link>
          )}
          <button type="button" role="menuitem" className={row} onClick={() => run(() => togglePin(historyId))}>
            {icon("tack")}{pinned ? "고정 해제" : "맨 위에 고정"}
          </button>
          {canDelete && (
            <button
              type="button"
              role="menuitem"
              className={`${row} text-danger`}
              onClick={() => { if (window.confirm("이 게시물을 삭제할까요? 사진 · 영상도 함께 지워져요.")) run(() => deleteHistory(historyId)); else setOpen(false); }}
            >
              <Icon name="trash" size={18} />삭제
            </button>
          )}
        </div>
      )}
    </div>
  );
}
