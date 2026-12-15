"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { leaveGroup, renameGroup, setGroupPrivate } from "@/app/actions/groups";
import { FormMessage } from "@/components/ui/FormMessage";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";

/** 코드 복사 · 초대하기(링크 공유: 누르면 코드 입력 없이 바로 가입, 비공개면 승인 요청) */
export function InviteActions({ code, groupName, isPrivate }: { code: string; groupName: string; isPrivate: boolean }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const flash = (k: "code" | "link") => { setCopied(k); setTimeout(() => setCopied(null), 1800); };
  async function copy() {
    await navigator.clipboard.writeText(code);
    flash("code");
  }
  async function invite() {
    const url = `${location.origin}/invite/${code}`;
    const text = isPrivate
      ? `'${groupName}' 그룹에 초대해요! 링크를 누르고 카카오로 시작하면 그룹장 승인 후 들어올 수 있어요.`
      : `'${groupName}' 그룹에 초대해요! 링크를 누르고 카카오로 시작하면 바로 들어와요.`;
    if (navigator.share) {
      try { await navigator.share({ title: `'${groupName}' 그룹 초대`, text, url }); } catch { /* 취소 */ }
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      flash("link");
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={copy} className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-bold text-on-accent">
          <Icon name={copied === "code" ? "check" : "copy"} size={16} />{copied === "code" ? "복사했어요" : "코드 복사"}
        </button>
        <button type="button" onClick={invite} className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FEE500] text-sm font-bold text-[#191919]">
          <Icon name={copied === "link" ? "check" : "share"} size={16} />{copied === "link" ? "링크 복사했어요" : "초대하기"}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">{copied === "code" ? "코드를 복사했어요" : copied === "link" ? "초대 링크를 복사했어요" : ""}</span>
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

/** 비공개 그룹 켜고 끄기 (그룹장) */
export function PrivateSwitch({ groupId, value }: { groupId: string; value: boolean }) {
  const [on, setOn] = useOptimistic(value);
  const [, start] = useTransition();
  const [error, setError] = useState<string>();
  const toggle = () => start(async () => {
    setOn(!on);
    const r = await setGroupPrivate(groupId, !on);
    setError(r?.error);
  });
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-bold">비공개 그룹</span>
          <span className="text-xs text-fg-2">초대코드로 들어오려면 그룹장 승인이 필요해요</span>
        </span>
        <button type="button" role="switch" aria-checked={on} aria-label="비공개 그룹" onClick={toggle} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? "bg-accent" : "bg-surface-3"}`}>
          <span className={`absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
        </button>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] font-medium text-danger">{error}</p>}
    </div>
  );
}

export function LeaveForm({ groupId, alone }: { groupId: string; alone: boolean }) {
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
      <FormMessage state={state} />
    </form>
  );
}
