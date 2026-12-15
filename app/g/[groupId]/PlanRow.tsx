import Link from "next/link";
import { ddayLabel, kst } from "@/lib/time";

type Props = { href: string; title: string; place: string | null; startsAt: Date; participants: number; past?: boolean };

/** 계획 한 줄: 날짜 · 제목 · 장소 · 참여 인원 · D-day */
export function PlanRow({ href, title, place, startsAt, participants, past = false }: Props) {
  const k = kst(startsAt);
  return (
    <Link href={href} className="flex items-center gap-3 rounded-[14px] bg-surface px-3.5 py-3 text-fg no-underline">
      <span className="flex w-11 shrink-0 flex-col items-center border-r border-line pr-3">
        <span className="text-[11px] text-fg-2">{past ? `${String(k.y).slice(2)}.${k.m}월` : `${k.m}월`}</span>
        <span className="text-xl font-black leading-tight">{k.d}</span>
      </span>
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="truncate text-[15px] font-bold">{title}</span>
        <span className="truncate text-xs text-fg-2">{[place, `참여 ${participants}명`].filter(Boolean).join(" · ")}</span>
      </span>
      <span className={`shrink-0 whitespace-nowrap text-xs font-bold ${past ? "text-fg-3" : "text-accent-text"}`}>{ddayLabel(startsAt)}</span>
    </Link>
  );
}
