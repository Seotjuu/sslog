"use client";

import { useActionState, useState } from "react";
import { updateName } from "@/app/actions/me";
import { FormMessage } from "@/components/ui/FormMessage";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function NameForm({ name }: { name: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState(async (prev: Awaited<ReturnType<typeof updateName>>, fd: FormData) => {
    const res = await updateName(prev, fd);
    if (res?.ok) setEditing(false);
    return res;
  }, undefined);

  if (!editing) {
    return (
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1">
          <span className="truncate text-xl font-black">{name}</span>
          <button type="button" onClick={() => setEditing(true)} aria-label="이름 바꾸기" className="flex size-8 cursor-pointer items-center justify-center text-fg-2"><Icon name="edit" size={16} /></button>
        </span>
        <FormMessage state={state} />
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-1.5">
      <div className="flex gap-1.5">
        <input name="name" defaultValue={name} required maxLength={20} autoFocus aria-label="내 이름" className="h-10 min-w-0 grow rounded-lg border border-line px-2.5 font-bold" />
        <SubmitButton className="h-10 shrink-0 rounded-lg bg-accent px-3 text-[13px] font-bold text-on-accent">저장</SubmitButton>
        <button type="button" onClick={() => setEditing(false)} className="h-10 shrink-0 cursor-pointer rounded-lg px-2 text-[13px] text-fg-2">취소</button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
