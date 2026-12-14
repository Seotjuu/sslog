"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { withdraw } from "@/app/actions/me";
import { FormMessage } from "@/components/ui/FormMessage";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function WithdrawForm({ blocked }: { blocked: string | null }) {
  const [state, action] = useActionState(withdraw, undefined);
  const [agree, setAgree] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] bg-surface px-4 py-3">
        <input type="checkbox" name="deleteMedia" className="size-5 accent-[var(--accent)]" />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-bold">내가 올린 사진 · 영상도 지우기</span>
          <span className="text-xs text-fg-2">체크하지 않으면 친구들 추억으로 남아요</span>
        </span>
      </label>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-1">
        <input type="checkbox" name="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="size-5 accent-[var(--danger)]" />
        <span className="text-sm">위 안내를 모두 확인했어요</span>
      </label>
      <FormMessage state={state} />
      {blocked && <p role="alert" className="m-0 text-[13px] font-medium text-danger">{blocked}</p>}
      <div className="flex gap-2">
        <Link href="/me/settings" className="flex h-[54px] flex-1 items-center justify-center rounded-2xl bg-surface-2 text-base font-bold text-fg no-underline">취소</Link>
        <SubmitButton disabled={!agree || !!blocked} pendingText="탈퇴하는 중…" className="h-[54px] flex-1 rounded-2xl bg-danger text-base font-bold text-white">탈퇴하기</SubmitButton>
      </div>
    </form>
  );
}
