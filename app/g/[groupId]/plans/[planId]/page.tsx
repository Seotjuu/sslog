import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteHistory } from "@/app/actions/me";
import { addMemo, addPersonalItem, deleteMemo, deletePersonalItem, deletePlan, togglePersonalItem, togglePlanItem } from "@/app/actions/plans";
import { Page } from "@/components/nav/AppShell";
import { Avatar } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { canManagePlans, isLeader } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { ddayLabel, formatDateTime, planPhase, relativeTime, type Phase } from "@/lib/time";

export async function generateMetadata({ params }: { params: Promise<{ planId: string }> }): Promise<Metadata> {
  const { planId } = await params;
  const plan = await db.plan.findUnique({ where: { id: planId }, select: { title: true } });
  return { title: plan?.title ?? "계획" };
}

export default async function PlanPage({ params }: { params: Promise<{ groupId: string; planId: string }> }) {
  const { groupId, planId } = await params;
  const { user, role } = await requireMember(groupId);
  const plan = await db.plan.findFirst({
    where: { id: planId, groupId },
    include: {
      participants: { include: { user: { select: { id: true, name: true, image: true } } } },
      items: { orderBy: { order: "asc" }, include: { checks: { select: { userId: true } } } },
      personalItems: { where: { userId: user.id }, orderBy: { createdAt: "asc" } },
      memos: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true, image: true } } } },
      histories: { orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true, image: true } }, media: { orderBy: { order: "asc" } } } },
    },
  });
  if (!plan) notFound();

  const g = `/g/${groupId}`;
  const phase = planPhase(plan.startsAt);
  const manage = canManagePlans(role);
  const participantCount = plan.participants.length;
  const myHistory = plan.histories.some((h) => h.userId === user.id);

  const prep = (
    <div className="flex flex-col gap-3">
      {plan.notice && (
        <section className="flex flex-col gap-2 rounded-[18px] bg-surface p-4">
          <h2 className="m-0 flex items-center gap-1.5 text-[15px] font-bold"><Icon name="pin" size={16} />공지</h2>
          <p className="m-0 whitespace-pre-line text-sm leading-relaxed">{plan.notice}</p>
        </section>
      )}

      <section className="flex flex-col gap-1 rounded-[18px] bg-surface p-4">
        <h2 className="m-0 mb-1 text-[15px] font-bold">준비물</h2>
        {plan.items.length === 0 && plan.personalItems.length === 0 && <p className="m-0 py-1 text-[13px] text-fg-2">아직 준비물이 없어요. 내 준비물을 추가해 보세요.</p>}
        {plan.items.map((it) => {
          const mine = it.checks.some((c) => c.userId === user.id);
          return (
            <form key={it.id} action={togglePlanItem.bind(null, it.id)}>
              <button type="submit" aria-pressed={mine} className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 text-left">
                <CheckBox on={mine} />
                <span className={`grow text-sm ${mine ? "text-fg-2 line-through" : ""}`}>{it.text}</span>
                <span className="text-xs text-fg-3">{it.checks.length}/{participantCount} 체크</span>
              </button>
            </form>
          );
        })}
        {plan.personalItems.map((it) => (
          <div key={it.id} className="flex min-h-11 items-center gap-2.5">
            <form action={togglePersonalItem.bind(null, it.id)} className="flex grow">
              <button type="submit" aria-pressed={it.done} className="flex min-h-11 grow cursor-pointer items-center gap-2.5 text-left">
                <CheckBox on={it.done} />
                <span className={`grow text-sm ${it.done ? "text-fg-2 line-through" : ""}`}>{it.text}</span>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-2">나만</span>
              </button>
            </form>
            <form action={deletePersonalItem.bind(null, it.id)}>
              <button type="submit" aria-label={`${it.text} 삭제`} className="flex size-9 cursor-pointer items-center justify-center text-fg-3"><Icon name="close" size={16} /></button>
            </form>
          </div>
        ))}
        <form action={addPersonalItem.bind(null, plan.id)} className="mt-1 flex gap-2">
          <input name="text" required maxLength={40} placeholder="내 준비물 추가 (나에게만 보여요)" aria-label="내 준비물 추가" className="h-10 min-w-0 grow rounded-xl border border-line px-3 text-sm" />
          <SubmitButton className="h-10 shrink-0 rounded-xl bg-surface-2 px-3 text-[13px] font-bold">추가</SubmitButton>
        </form>
      </section>

      <section className="flex flex-col gap-3 rounded-[18px] bg-surface p-4">
        <h2 className="m-0 text-[15px] font-bold">메모 {plan.memos.length > 0 && <span className="text-fg-2">{plan.memos.length}</span>}</h2>
        {plan.memos.map((m) => (
          <div key={m.id} className="flex gap-2.5">
            <Avatar name={m.user?.name ?? "탈퇴"} image={m.user?.image} id={m.user?.id} size={30} />
            <div className="flex grow flex-col gap-0.5">
              <span className="text-[13px] font-bold">{m.user?.name ?? "탈퇴한 멤버"} <span className="font-normal text-fg-3">{relativeTime(m.createdAt)}</span></span>
              <span className="whitespace-pre-line text-sm leading-relaxed text-fg-2">{m.text}</span>
            </div>
            {(m.userId === user.id || isLeader(role)) && (
              <form action={deleteMemo.bind(null, m.id)}>
                <button type="submit" aria-label="메모 삭제" className="flex size-8 cursor-pointer items-center justify-center text-fg-3"><Icon name="close" size={14} /></button>
              </form>
            )}
          </div>
        ))}
        <form action={addMemo.bind(null, plan.id)} className="flex gap-2">
          <input name="text" required maxLength={300} placeholder="메모 남기기" aria-label="메모 남기기" className="h-10 min-w-0 grow rounded-xl border border-line px-3 text-sm" />
          <SubmitButton className="h-10 shrink-0 rounded-xl bg-accent px-3 text-[13px] font-bold text-on-accent">남기기</SubmitButton>
        </form>
      </section>
    </div>
  );

  const histories = (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-[17px] font-bold">히스토리 {plan.histories.length > 0 && <span className="text-fg-2">{plan.histories.length}</span>}</h2>
        <Link href={`${g}/plans/${plan.id}/history/new`} className="flex h-11 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-bold text-on-accent no-underline">
          <Icon name="camera" size={18} />{myHistory ? "하나 더 남기기" : "나의 히스토리 남기기"}
        </Link>
      </div>
      {plan.histories.length === 0 && (
        <div className="flex flex-col items-center gap-1 rounded-[18px] bg-surface px-4 py-8 text-center">
          <span className="text-[15px] font-bold">첫 히스토리를 남겨 주세요</span>
          <span className="text-[13px] text-fg-2">사진 · 영상과 한 줄이면 충분해요</span>
        </div>
      )}
      {plan.histories.map((h) => (
        <article key={h.id} className="flex flex-col gap-3 rounded-[20px] bg-surface p-4">
          <div className="flex items-center gap-2.5">
            <Avatar name={h.user?.name ?? "탈퇴"} image={h.user?.image} id={h.user?.id} size={36} />
            <span className="flex grow flex-col">
              <span className="text-sm font-bold">{h.user?.name ?? "탈퇴한 멤버"}</span>
              <span className="text-xs text-fg-2">{relativeTime(h.createdAt)}{h.media.length ? ` · 사진 · 영상 ${h.media.length}` : ""}</span>
            </span>
            {(h.userId === user.id || isLeader(role)) && (
              <form action={deleteHistory.bind(null, h.id)}>
                <ConfirmButton message="이 히스토리를 삭제할까요? 사진 · 영상도 함께 지워져요." aria-label="히스토리 삭제" className="flex size-9 items-center justify-center text-fg-3"><Icon name="trash" size={18} /></ConfirmButton>
              </form>
            )}
          </div>
          {h.text && <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed">{h.text}</p>}
          {h.media.length > 0 && (
            <div className={`grid gap-2 ${h.media.length === 1 ? "grid-cols-1" : h.media.length === 2 || h.media.length === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
              {h.media.map((m) =>
                m.kind === "VIDEO" ? (
                  <video key={m.id} src={mediaUrl(m.id)} controls playsInline preload="metadata" className={`w-full rounded-xl bg-black object-cover ${h.media.length === 1 ? "max-h-[480px]" : "aspect-square"}`} />
                ) : (
                  <a key={m.id} href={mediaUrl(m.id)} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrl(m.id)} alt="" loading="lazy" className={`w-full rounded-xl bg-surface-2 object-cover ${h.media.length === 1 ? "max-h-[480px]" : "aspect-square"}`} />
                  </a>
                ),
              )}
            </div>
          )}
        </article>
      ))}
    </section>
  );

  return (
    <Page wide>
      <div className="-mx-2 flex h-12 items-center gap-1">
        <Link href={g} aria-label="뒤로" className="flex size-11 items-center justify-center text-fg"><Icon name="back" size={22} stroke={2.2} /></Link>
        <span className="grow" />
        {manage && (
          <>
            <Link href={`${g}/plans/${plan.id}/edit`} aria-label="계획 고치기" className="flex size-11 items-center justify-center text-fg-2"><Icon name="edit" /></Link>
            <form action={deletePlan.bind(null, plan.id)}>
              <ConfirmButton message="이 계획을 삭제할까요? 준비물 · 메모 · 히스토리가 모두 지워져요." aria-label="계획 삭제" className="flex size-11 items-center justify-center text-fg-2"><Icon name="trash" /></ConfirmButton>
            </form>
          </>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-fg-2">{[formatDateTime(plan.startsAt), plan.place].filter(Boolean).join(" · ")}</span>
          <h1 className="m-0 text-2xl font-black lg:text-3xl">{plan.title}</h1>
          <div className="flex items-center gap-2">
            <span className="flex">
              {plan.participants.slice(0, 6).map((p) => (
                <span key={p.userId} className="-mr-1.5 rounded-full border-2 border-bg"><Avatar name={p.user.name} image={p.user.image} id={p.user.id} size={26} /></span>
              ))}
            </span>
            <span className="pl-2 text-xs text-fg-2">참여 {participantCount}명</span>
          </div>
        </div>
        <Stepper phase={phase} dday={ddayLabel(plan.startsAt)} />
      </div>

      {phase === "prep" ? (
        <div className="lg:max-w-[640px]">{prep}</div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
          <div className="min-w-0 grow">{histories}</div>
          <details className="group rounded-[18px] lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-[18px] bg-surface px-4 text-sm font-bold">
              준비 기록 다시 보기 <Icon name="down" size={18} className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="pt-3">{prep}</div>
          </details>
          <aside className="hidden w-[340px] shrink-0 lg:block">{prep}</aside>
        </div>
      )}
    </Page>
  );
}

function CheckBox({ on }: { on: boolean }) {
  return (
    <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-[7px] border-2 ${on ? "border-accent bg-accent text-on-accent" : "border-line-strong"}`}>
      {on && <Icon name="check" size={14} stroke={3.2} />}
    </span>
  );
}

function Stepper({ phase, dday }: { phase: Phase; dday: string }) {
  const steps: { key: Phase; label: string }[] = [
    { key: "prep", label: phase === "prep" ? `준비 중 · ${dday}` : "준비" },
    { key: "today", label: phase === "today" ? "오늘 · 히스토리 열림" : "당일" },
    { key: "past", label: "추억" },
  ];
  const idx = steps.findIndex((s) => s.key === phase);
  return (
    <ol aria-label="계획 단계" className="m-0 flex list-none gap-1 self-start rounded-full bg-surface p-1 text-[13px] font-bold">
      {steps.map((s, i) => (
        <li
          key={s.key}
          aria-current={i === idx ? "step" : undefined}
          className={`flex h-[34px] items-center gap-1 rounded-full px-3 ${i === idx ? "bg-accent text-on-accent" : i < idx ? "text-fg-2" : "text-fg-3"}`}
        >
          {i < idx && <Icon name="check" size={14} />}
          {s.label}
        </li>
      ))}
    </ol>
  );
}
