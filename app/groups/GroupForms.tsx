"use client";

import { useActionState, useState } from "react";
import { createGroup, joinGroup } from "@/app/actions/groups";
import { FormMessage } from "@/components/ui/FormMessage";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function JoinForm() {
  const [state, action] = useActionState(joinGroup, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="code" className="text-[13px] font-bold text-fg-2">초대코드</label>
      <input
        id="code"
        name="code"
        required
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={6}
        placeholder="6자리"
        className="h-16 rounded-2xl border-[1.5px] border-line px-4 text-center text-[28px] font-black uppercase tracking-[0.3em] focus:border-accent-text"
      />
      <FormMessage state={state} />
      <SubmitButton pendingText="찾는 중…" className="h-[54px] rounded-2xl bg-accent text-base font-bold text-on-accent">
        그룹 들어가기
      </SubmitButton>
    </form>
  );
}

export function CreateForm() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createGroup, undefined);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="h-12 cursor-pointer rounded-2xl border-[1.5px] border-dashed border-line-strong text-sm font-bold text-fg-2">
        + 새 그룹 만들기
      </button>
    );
  }
  return (
    <form action={action} className="sl-up flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <label htmlFor="gname" className="text-[13px] font-bold text-fg-2">새 그룹 이름 <span className="font-normal">· 만든 사람이 그룹장이 돼요</span></label>
      <input id="gname" name="name" required maxLength={20} placeholder="예: 고딩 5인방" className="h-12 rounded-xl border border-line px-3.5" autoFocus />
      <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-2 px-3.5 py-3">
        <input type="checkbox" name="private" className="size-5 shrink-0 cursor-pointer accent-accent" />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-bold">비공개 그룹</span>
          <span className="text-xs text-fg-2">초대코드를 입력해도 그룹장이 승인해야 들어올 수 있어요</span>
        </span>
      </label>
      <FormMessage state={state} />
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-12 flex-1 cursor-pointer rounded-xl bg-surface-2 text-sm font-bold">취소</button>
        <SubmitButton className="h-12 flex-[2] rounded-xl bg-accent text-sm font-bold text-on-accent">만들기</SubmitButton>
      </div>
    </form>
  );
}
