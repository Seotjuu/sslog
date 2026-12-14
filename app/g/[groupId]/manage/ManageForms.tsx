"use client";

import { useActionState, useState } from "react";
import { leaveGroup, renameGroup } from "@/app/actions/groups";
import { FormMessage } from "@/components/ui/FormMessage";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function InviteActions({ code, groupName }: { code: string; groupName: string }) {
  const [copied, setCopied] = useState(false);
  const text = `'${groupName}' 그룹에 초대해요! sslog에서 초대코드 ${code} 를 입력해 주세요.`;
  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  async function share() {
    const url = `${location.origin}/groups`;
    if (navigator.share) {
      try { await navigator.share({ title: "sslog 초대", text, url }); } catch { /* 취소 */ }
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={copy} className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-bold text-on-accent">
          <Icon name={copied ? "check" : "copy"} size={16} />{copied ? "복사했어요" : "코드 복사"}
        </button>
        <button type="button" onClick={share} className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FEE500] text-sm font-bold text-[#191919]">
          <Icon name="share" size={16} />공유하기
        </button>
      </div>
      <span aria-live="polite" className="sr-only">{copied ? "복사했어요" : ""}</span>
    </div>
  );
}

export function RenameForm({ groupId, name }: { groupId: string; name: string }) {
  const [state, action] = useActionState(renameGroup.bind(null, groupId), undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="gname" className="text-[13px] font-bold text-fg-2">그룹 이름</label>
      <div className="flex gap-2">
        <input id="gname" name="name" defaultValue={name} required maxLength={20} className="h-11 min-w-0 grow rounded-xl border border-line px-3" />
        <SubmitButton className="h-11 shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-on-accent">저장</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function LeaveForm({ groupId, isLeader, alone }: { groupId: string; isLeader: boolean; alone: boolean }) {
  const [state, action] = useActionState(async () => leaveGroup(groupId), undefined);
  const msg = alone ? "혼자 남은 그룹이라 나가면 그룹과 기록이 모두 삭제돼요. 나갈까요?" : "그룹에서 나갈까요? 다시 들어오려면 초대코드가 필요해요.";
  return (
    <form action={action} className="flex flex-col gap-2">
      <button
        type="submit"
        onClick={(e) => { if (!window.confirm(msg)) e.preventDefault(); }}
        className="h-11 cursor-pointer rounded-xl border border-line-strong text-sm font-bold text-danger"
      >
        그룹 나가기
      </button>
      {isLeader && !alone && <p className="m-0 text-xs text-fg-2">그룹장은 다른 멤버에게 그룹장을 넘긴 뒤에 나갈 수 있어요.</p>}
      <FormMessage state={state} />
    </form>
  );
}
