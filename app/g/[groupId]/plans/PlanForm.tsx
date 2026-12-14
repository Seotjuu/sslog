"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions/groups";
import { Avatar } from "@/components/ui/Brand";
import { FormMessage } from "@/components/ui/FormMessage";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";

type Member = { id: string; name: string | null; image: string | null; isMe: boolean };
type Defaults = { title: string; date: string; time: string; place: string; notice: string; notifyOn: boolean; notifyTime: string; participants: string[]; items: string[] };

export function PlanForm({
  action,
  members,
  defaults,
  cancelHref,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  members: Member[];
  defaults: Defaults;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const [picked, setPicked] = useState(new Set(defaults.participants));
  const [items, setItems] = useState(defaults.items);
  const [draft, setDraft] = useState("");
  const [notifyOn, setNotifyOn] = useState(defaults.notifyOn);
  const all = picked.size === members.length;

  const toggle = (m: Member) => {
    if (m.isMe) return;
    setPicked((s) => { const n = new Set(s); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); return n; });
  };
  const addItem = () => {
    const t = draft.trim();
    if (t && !items.includes(t)) setItems([...items, t]);
    setDraft("");
  };

  const field = "h-12 w-full rounded-xl border border-line px-3.5 text-[15px]";
  const label = "text-[13px] font-bold text-fg-2";

  return (
    <form action={formAction} className="flex flex-col">
      <div className="sticky top-0 z-10 -mx-5 flex h-14 items-center justify-between border-b border-line bg-bg px-3 lg:static lg:mx-0 lg:border-0 lg:px-0">
        <Link href={cancelHref} aria-label="닫기" className="flex size-11 items-center justify-center text-fg"><Icon name="close" size={22} stroke={2.2} /></Link>
        <h1 className="m-0 text-[17px] font-bold">{submitLabel === "저장" ? "계획 고치기" : "새 계획"}</h1>
        <SubmitButton className="h-11 px-2 text-[15px] font-bold text-accent-text" pendingText="저장 중…">{submitLabel}</SubmitButton>
      </div>

      <div className="flex flex-col gap-4 pt-4">
        <FormMessage state={state} />
        <label className="flex flex-col gap-2">
          <span className={label}>제목</span>
          <input name="title" required maxLength={40} defaultValue={defaults.title} placeholder="예: 연말 파티 & 마니또" className={`${field} border-[1.5px] font-bold`} />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-2">
            <span className={label}>날짜</span>
            <input type="date" name="date" required defaultValue={defaults.date} className={field} />
          </label>
          <label className="flex flex-col gap-2">
            <span className={label}>시간</span>
            <input type="time" name="time" required defaultValue={defaults.time} className={field} />
          </label>
        </div>

        <label className="flex flex-col gap-2">
          <span className={label}>장소</span>
          <input name="place" maxLength={60} defaultValue={defaults.place} placeholder="예: 홍대 파티룸" className={field} />
        </label>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <div className="flex items-center justify-between">
            <legend className={label}>참여 인원 <span className="font-normal">· {picked.size} / {members.length}명 · 고른 멤버만 알림</span></legend>
            <button
              type="button"
              onClick={() => setPicked(all ? new Set(members.filter((m) => m.isMe).map((m) => m.id)) : new Set(members.map((m) => m.id)))}
              className="h-8 cursor-pointer px-0.5 text-[13px] font-bold text-accent-text"
            >
              {all ? "선택 해제" : "모두 선택"}
            </button>
          </div>
          <div className="flex flex-wrap gap-x-1 gap-y-3">
            {members.map((m) => {
              const on = picked.has(m.id);
              return (
                <button key={m.id} type="button" aria-pressed={on} onClick={() => toggle(m)} className={`flex w-[62px] cursor-pointer flex-col items-center gap-1 transition-opacity ${on ? "" : "opacity-45"}`}>
                  <span className={`relative rounded-full border-[2.5px] transition-colors ${on ? "border-accent" : "border-transparent"}`}>
                    <Avatar name={m.name} image={m.image} id={m.id} size={42} />
                    <span className={`absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border-2 border-bg bg-accent text-on-accent transition-transform ${on ? "scale-100" : "scale-0"}`}>
                      <Icon name="check" size={11} stroke={3.6} />
                    </span>
                  </span>
                  <span className={`max-w-full truncate text-xs ${on ? "font-bold" : "font-medium"}`}>{m.name}{m.isMe ? " (나)" : ""}</span>
                </button>
              );
            })}
          </div>
          {[...picked].map((id) => <input key={id} type="hidden" name="participants" value={id} />)}
        </fieldset>

        <div className="flex flex-col gap-2">
          <span className={label}>공통 준비물 <span className="font-normal">· 참여자가 각자 체크 · 개인 준비물은 각자 추가</span></span>
          <div className="flex flex-wrap gap-2">
            {items.map((it) => (
              <span key={it} className="flex h-9 items-center gap-1.5 rounded-full bg-accent-tint pl-3 pr-1.5 text-[13px] font-bold text-accent-text">
                {it}
                <button type="button" aria-label={`${it} 빼기`} onClick={() => setItems(items.filter((x) => x !== it))} className="flex size-7 cursor-pointer items-center justify-center rounded-full">
                  <Icon name="close" size={14} stroke={2.4} />
                </button>
                <input type="hidden" name="items" value={it} />
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addItem(); } }}
              maxLength={40}
              placeholder="준비물 입력 후 추가"
              aria-label="공통 준비물 추가"
              className="h-10 min-w-0 grow rounded-xl border border-line px-3 text-sm"
            />
            <button type="button" onClick={addItem} className="h-10 shrink-0 cursor-pointer rounded-xl border-[1.5px] border-dashed border-line-strong px-3 text-[13px] text-fg-2">+ 추가</button>
          </div>
        </div>

        <label className="flex flex-col gap-2">
          <span className={label}>공지 <span className="font-normal">· 상단에 고정돼요</span></span>
          <textarea name="notice" rows={2} maxLength={500} defaultValue={defaults.notice} placeholder="예: 회비 3만원 23일까지 입금!" className="resize-none rounded-xl border border-line px-3.5 py-3 text-sm leading-relaxed" />
        </label>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3.5">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-bold">당일 알림</span>
            <span className="text-xs text-fg-2">&quot;오늘 ~ 일정이 있어요&quot; 알림 (곧 열려요)</span>
          </span>
          <span className="flex items-center gap-2">
            {notifyOn && <input type="time" name="notifyTime" defaultValue={defaults.notifyTime} aria-label="알림 시각" className="h-9 rounded-lg border border-line px-2 text-sm" />}
            <button type="button" role="switch" aria-checked={notifyOn} aria-label="당일 알림" onClick={() => setNotifyOn(!notifyOn)} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${notifyOn ? "bg-accent" : "bg-surface-3"}`}>
              <span className={`absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white shadow transition-transform ${notifyOn ? "translate-x-5" : ""}`} />
            </button>
            {notifyOn && <input type="hidden" name="notify" value="on" />}
          </span>
        </div>

        <p className="m-0 flex items-center gap-1.5 text-xs text-fg-2">
          <Icon name="shield" size={14} />그룹장 · 작성자 권한이 있는 멤버만 계획을 만들 수 있어요
        </p>
      </div>
    </form>
  );
}
