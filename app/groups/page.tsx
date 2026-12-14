import type { Metadata } from "next";
import Link from "next/link";
import { tint } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { CreateForm, JoinForm } from "./GroupForms";

export const metadata: Metadata = { title: "그룹" };

export default async function GroupsPage() {
  const user = await requireUser();
  const memberships = await db.membership.findMany({
    where: { userId: user.id },
    orderBy: { lastVisitedAt: "desc" },
    include: { group: { include: { _count: { select: { memberships: true } } } } },
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-7 px-5 pb-12 pt-6">
      <header className="flex items-center justify-between">
        {memberships.length > 0 ? (
          <Link href="/" aria-label="뒤로" className="-ml-2 flex size-11 items-center justify-center text-fg"><Icon name="back" size={22} /></Link>
        ) : <span />}
        <Link href="/profile" className="text-sm font-bold text-fg-2">{user.name}</Link>
      </header>

      <section className="flex flex-col gap-2">
        <h1 className="m-0 text-2xl font-black leading-snug">초대코드로 그룹에 들어가요</h1>
        <p className="m-0 text-sm leading-relaxed text-fg-2">들어가는 순간 그 그룹의 지난 계획과 추억이 모두 보여요.</p>
      </section>

      <JoinForm />

      <section className="flex flex-col gap-3">
        <h2 className="m-0 text-[15px] font-bold">내 그룹 {memberships.length > 0 && <span className="text-fg-2">{memberships.length}</span>}</h2>
        {memberships.length === 0 && <p className="m-0 rounded-2xl bg-surface px-4 py-5 text-center text-sm text-fg-2">아직 들어간 그룹이 없어요</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {memberships.map((m) => (
            <li key={m.id}>
              <Link href={`/g/${m.groupId}`} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 text-fg no-underline">
                <span className={`flex size-11 items-center justify-center rounded-xl text-base font-black text-fg ${tint(m.groupId)}`}>{m.group.name.charAt(0)}</span>
                <span className="flex grow flex-col">
                  <span className="text-[15px] font-bold">{m.group.name}</span>
                  <span className="text-xs text-fg-2">멤버 {m.group._count.memberships}명 · {ROLE_LABEL[m.role]}</span>
                </span>
                <Icon name="next" size={18} className="text-fg-3" />
              </Link>
            </li>
          ))}
        </ul>
        <CreateForm />
      </section>
    </main>
  );
}
