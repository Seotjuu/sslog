import type { Metadata } from "next";
import { Page, TopBar } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { requireMember } from "@/lib/session";
import { startOfTodayKst } from "@/lib/time";
import { PlanRow } from "../PlanRow";

export const metadata: Metadata = { title: "전체 계획" };

const select = { id: true, title: true, place: true, startsAt: true, _count: { select: { participants: true } } } as const;

/** 홈의 "계획 전체 보기": 다가오는 계획 전부(가까운 순) + 지난 계획(최근 순) */
export default async function PlansPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const today = startOfTodayKst();
  const [, upcoming, past] = await Promise.all([
    requireMember(groupId),
    db.plan.findMany({ where: { groupId, startsAt: { gte: today } }, orderBy: { startsAt: "asc" }, take: 200, select }),
    db.plan.findMany({ where: { groupId, startsAt: { lt: today } }, orderBy: { startsAt: "desc" }, take: 200, select }),
  ]);
  const g = `/g/${groupId}`;

  return (
    <Page>
      <TopBar title="전체 계획" back={g} />
      <section className="flex flex-col gap-2.5">
        <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">다가오는 계획 <span className="text-fg-2">{upcoming.length}</span></h2>
        {upcoming.length === 0 ? (
          <p className="m-0 rounded-[14px] bg-surface px-4 py-5 text-center text-[13px] text-fg-2">아직 다가오는 계획이 없어요</p>
        ) : (
          upcoming.map((p) => <PlanRow key={p.id} href={`${g}/plans/${p.id}`} title={p.title} place={p.place} startsAt={p.startsAt} participants={p._count.participants} />)
        )}
      </section>
      {past.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">지난 계획 <span className="text-fg-2">{past.length}</span></h2>
          {past.map((p) => <PlanRow key={p.id} past href={`${g}/plans/${p.id}`} title={p.title} place={p.place} startsAt={p.startsAt} participants={p._count.participants} />)}
        </section>
      )}
    </Page>
  );
}
