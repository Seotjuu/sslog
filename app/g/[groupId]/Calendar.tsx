"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { DAYS, formatTime, kst, kstDateKey, type Phase } from "@/lib/time";

type Item = { id: string; title: string; place: string | null; iso: string; phase: Phase };

export function Calendar({ groupId, plans }: { groupId: string; plans: Item[] }) {
  const today = kst(new Date());
  const todayKey = kstDateKey(new Date());
  const [ym, setYm] = useState({ y: today.y, m: today.m });
  const [sel, setSel] = useState(todayKey);

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const p of plans) {
      const key = kstDateKey(new Date(p.iso));
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    return map;
  }, [plans]);

  const first = new Date(Date.UTC(ym.y, ym.m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(ym.y, ym.m, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => i - first + 1);
  const key = (d: number) => `${ym.y}-${String(ym.m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const move = (n: number) => setYm(({ y, m }) => { const t = new Date(Date.UTC(y, m - 1 + n, 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 }; });

  const selItems = byDay.get(sel) ?? [];
  const [sy, sm, sd] = sel.split("-").map(Number);
  const selDow = DAYS[new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay()];

  return (
    <div className="flex flex-col gap-3.5">
      <section className="flex flex-col gap-1.5 rounded-[20px] bg-surface px-2.5 pb-2.5 pt-3">
        <div className="flex items-center justify-between px-1">
          <button type="button" onClick={() => move(-1)} aria-label="이전 달" className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-fg-2"><Icon name="back" stroke={2.2} /></button>
          <h2 className="m-0 text-[17px] font-black">{ym.y}년 {ym.m}월</h2>
          <button type="button" onClick={() => move(1)} aria-label="다음 달" className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-fg-2"><Icon name="next" stroke={2.2} /></button>
        </div>
        <div aria-hidden="true" className="grid grid-cols-7 text-center text-xs font-bold text-fg-3">
          {DAYS.map((d, i) => <span key={d} className={i === 0 ? "text-danger" : ""}>{d}</span>)}
        </div>
        <div role="grid" aria-label={`${ym.y}년 ${ym.m}월`} className="grid grid-cols-7 gap-y-0.5">
          {cells.map((d, i) => {
            if (d < 1 || d > days) return <span key={i} />;
            const k = key(d);
            const items = byDay.get(k) ?? [];
            const isSel = k === sel, isToday = k === todayKey, past = k < todayKey;
            const dot = items.length ? (items.every((p) => p.phase === "past") ? "bg-fg-3" : "bg-accent") : "bg-transparent";
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSel(k)}
                aria-pressed={isSel}
                aria-label={`${ym.m}월 ${d}일${items.length ? `, 계획 ${items.length}개` : ""}`}
                className="flex h-[46px] cursor-pointer flex-col items-center justify-center gap-[3px]"
              >
                <span className={`flex size-8 items-center justify-center rounded-full border-[1.5px] text-sm ${isSel ? "border-accent bg-accent font-black text-on-accent" : isToday ? "border-fg font-black" : "border-transparent font-medium"} ${!isSel && i % 7 === 0 ? "text-danger" : !isSel && past ? "text-fg-2" : ""}`}>{d}</span>
                <span className={`size-[5px] rounded-full ${dot}`} />
              </button>
            );
          })}
        </div>
        <div className="flex justify-center gap-3.5 pt-0.5 text-[11px] text-fg-2">
          <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-accent" />다가오는 계획</span>
          <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-fg-3" />지난 계획 · 추억</span>
        </div>
      </section>

      <section key={sel} className="sl-up flex flex-col gap-2.5">
        <h2 className="m-0 px-1 text-[15px] font-bold">{sm}월 {sd}일 ({selDow}){sel === todayKey ? " · 오늘" : ""}</h2>
        {selItems.length === 0 ? (
          <div className="flex flex-col items-center gap-1 rounded-2xl bg-surface px-3.5 py-[18px] text-center">
            <span className="text-sm font-bold">이 날은 계획이 없어요</span>
            <Link href={`/g/${groupId}/plans/new?date=${sel}`} className="text-xs text-accent-text">이 날짜로 계획 추가</Link>
          </div>
        ) : (
          selItems.map((p) => (
            <Link key={p.id} href={`/g/${groupId}/plans/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 text-fg no-underline">
              <span className={`w-1 self-stretch rounded-sm ${p.phase === "past" ? "bg-fg-3" : "bg-accent"}`} />
              <span className="flex grow flex-col gap-0.5">
                <span className="text-xs text-fg-2">{[formatTime(new Date(p.iso)), p.place].filter(Boolean).join(" · ")}</span>
                <span className="text-base font-bold">{p.title}</span>
              </span>
              <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${p.phase === "past" ? "bg-surface-2 text-fg-2" : "bg-accent-tint text-accent-text"}`}>
                {p.phase === "past" ? "추억" : p.phase === "today" ? "오늘" : "예정"}
              </span>
            </Link>
          ))
        )}
      </section>
    </div>
  );
}
