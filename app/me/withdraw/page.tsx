import type { Metadata } from "next";
import Link from "next/link";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Icon } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { WithdrawForm } from "./WithdrawForm";

export const metadata: Metadata = { title: "탈퇴하기" };

export default async function WithdrawPage() {
  const user = await requireUser();
  const leading = await db.membership.findMany({
    where: { userId: user.id, role: "LEADER" },
    include: { group: { select: { id: true, name: true, _count: { select: { memberships: true } } } } },
  });
  const blocking = leading.filter((m) => m.group._count.memberships > 1);
  const solo = leading.filter((m) => m.group._count.memberships === 1);

  return (
    <Page>
      <TopBar title="탈퇴하기" back="/me/settings" />
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <span className="flex size-16 items-center justify-center rounded-[20px] bg-surface-2 text-danger"><Icon name="warn" size={30} /></span>
        <h2 className="m-0 text-xl font-black">정말 탈퇴할까요?</h2>
        <p className="m-0 text-sm text-fg-2">{user.name}님의 SSLOG 계정이 삭제돼요</p>
      </div>

      {blocking.length > 0 && (
        <section className="flex flex-col gap-2 rounded-[18px] border-[1.5px] border-danger bg-surface p-4">
          <span className="text-sm font-bold text-danger">먼저 그룹장을 넘겨 주세요</span>
          {blocking.map((m) => (
            <Link key={m.id} href={`/g/${m.group.id}/manage`} className="flex min-h-11 items-center justify-between text-sm text-fg no-underline">
              {m.group.name} · 멤버 {m.group._count.memberships}명 <span className="text-accent-text">그룹 관리로</span>
            </Link>
          ))}
        </section>
      )}

      <ul className="m-0 flex list-none flex-col gap-3 rounded-[18px] bg-surface p-4 text-sm leading-relaxed">
        <li className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-fg-3" />속한 그룹에서 모두 나가게 되고, 다시 들어오려면 초대코드가 필요해요.</li>
        <li className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-fg-3" />내가 남긴 히스토리 글은 &apos;탈퇴한 멤버&apos;로 남아요.</li>
        {solo.length > 0 && (
          <li className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-danger" />혼자 있는 그룹 {solo.map((m) => `'${m.group.name}'`).join(", ")}은(는) 기록과 함께 삭제돼요.</li>
        )}
        <li className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-fg-3" />탈퇴 후에는 되돌릴 수 없어요.</li>
      </ul>

      <WithdrawForm blocked={blocking.length ? `'${blocking[0].group.name}' 그룹장을 넘긴 뒤에 탈퇴할 수 있어요.` : null} />
    </Page>
  );
}
