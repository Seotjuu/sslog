import type { Metadata } from "next";
import Link from "next/link";
import { HistoryCard } from "@/components/history/HistoryCard";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Icon } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { isLeader } from "@/lib/roles";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "추억 보관함" };

const NO_PLAN = "none";

/** 추억 피드: 계획 히스토리 · 계획 없이 올린 추억을 최신순으로. 계획 이름으로 거르기 */
export default async function ArchivePage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ plan?: string }> }) {
  const { groupId } = await params;
  const { plan: filter } = await searchParams;
  const { user, role } = await requireMember(groupId);
  const g = `/g/${groupId}`;

  const [plans, hasLoose] = await Promise.all([
    // 기록이 있는 계획만, 최근 기록 순
    db.plan.findMany({
      where: { groupId, histories: { some: {} } },
      select: { id: true, title: true, histories: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    db.history.count({ where: { groupId, planId: null } }).then((n) => n > 0),
  ]);
  plans.sort((a, b) => b.histories[0].createdAt.getTime() - a.histories[0].createdAt.getTime());
  const active = filter === NO_PLAN || plans.some((p) => p.id === filter) ? filter : undefined;

  const feed = await db.history.findMany({
    where: { groupId, ...(active === NO_PLAN ? { planId: null } : active ? { planId: active } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { id: true, name: true, image: true } },
      media: { orderBy: { order: "asc" }, select: { id: true, kind: true } },
      plan: { select: { id: true, title: true } },
    },
  });

  const chips = [
    { key: undefined, label: "전체" },
    ...plans.map((p) => ({ key: p.id, label: p.title })),
    ...(hasLoose ? [{ key: NO_PLAN, label: "계획 없는 추억" }] : []),
  ];

  return (
    <Page>
      <TopBar
        title="추억 보관함"
        right={
          <Link href={`${g}/memories/new`} className="flex h-10 items-center gap-1 rounded-xl bg-accent px-3.5 text-sm font-bold text-on-accent no-underline">
            <Icon name="plus" size={16} stroke={2.4} />추억 올리기
          </Link>
        }
      />

      {chips.length > 1 && (
        <nav aria-label="계획 이름으로 거르기" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
          {chips.map((c) => {
            const on = c.key === active;
            return (
              <Link
                key={c.key ?? "all"}
                href={c.key ? `${g}/archive?plan=${c.key}` : `${g}/archive`}
                aria-current={on ? "true" : undefined}
                className={`flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] no-underline ${on ? "bg-fg font-bold text-bg" : "border border-line-strong font-medium text-fg-2"}`}
              >
                {c.label}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="mx-auto flex w-full max-w-[480px] flex-col gap-3">
        {feed.length === 0 && (
          <p className="m-0 rounded-[18px] bg-surface px-4 py-10 text-center text-sm text-fg-2">계획이 없어도 괜찮아요. 사진 · 영상과 한 줄로 추억을 남겨 보세요</p>
        )}
        {feed.map((h) => (
          <HistoryCard
            key={h.id}
            h={h}
            square
            canDelete={h.userId === user.id || isLeader(role)}
            plan={h.plan ? { href: `${g}/plans/${h.plan.id}`, title: h.plan.title } : null}
          />
        ))}
      </div>
    </Page>
  );
}
