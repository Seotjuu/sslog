import type { Metadata } from "next";
import Link from "next/link";
import { HistoryCard } from "@/components/history/HistoryCard";
import { Page, TopBar } from "@/components/nav/AppShell";
import { NewPostMenu } from "@/components/NewPostMenu";
import { tint } from "@/components/ui/Brand";
import { Icon, type IconName } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { isLeader } from "@/lib/roles";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "추억 보관함" };

const NO_PLAN = "none";
const VIEWS: { key: string; icon: IconName; label: string }[] = [
  { key: "feed", icon: "feed", label: "피드로 보기" },
  { key: "grid2", icon: "grid2", label: "2열로 보기" },
  { key: "grid3", icon: "grid3", label: "3열로 보기" },
];

/** 추억 피드: 고정 3개가 맨 위, 나머지는 최신순. 계획 이름으로 거르기 · 피드/2열/3열 보기 */
export default async function ArchivePage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ plan?: string; view?: string }> }) {
  const { groupId } = await params;
  const { plan: filter, view: rawView } = await searchParams;
  const g = `/g/${groupId}`;
  const view = VIEWS.some((v) => v.key === rawView) ? rawView! : "feed";
  const feedQuery = (f: string | undefined) => db.history.findMany({
    where: { groupId, ...(f === NO_PLAN ? { planId: null } : f ? { planId: f } : {}) },
    orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: 60,
    include: {
      user: { select: { id: true, name: true, image: true } },
      media: { orderBy: { order: "asc" }, select: { id: true, kind: true } },
      plan: { select: { id: true, title: true } },
    },
  });

  // 권한 확인 · 필터 목록 · 피드를 동시에 읽음 (멤버가 아니면 requireMember가 404로 끊음)
  const [{ user, role }, plans, hasLoose, firstFeed] = await Promise.all([
    requireMember(groupId),
    // 기록이 있는 계획만, 최근 기록 순
    db.plan.findMany({
      where: { groupId, histories: { some: {} } },
      select: { id: true, title: true, histories: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    db.history.count({ where: { groupId, planId: null } }).then((n) => n > 0),
    feedQuery(filter),
  ]);
  plans.sort((a, b) => b.histories[0].createdAt.getTime() - a.histories[0].createdAt.getTime());
  const active = filter === NO_PLAN || plans.some((p) => p.id === filter) ? filter : undefined;

  // 다른 그룹 계획 id 같은 잘못된 필터면 전체로 다시 읽음
  const feed = active === filter ? firstFeed : await feedQuery(active);

  const href = (q: { plan?: string; view?: string }) => {
    const p = new URLSearchParams();
    if (q.plan) p.set("plan", q.plan);
    if (q.view && q.view !== "feed") p.set("view", q.view);
    const s = p.toString();
    return s ? `${g}/archive?${s}` : `${g}/archive`;
  };

  const chips = [
    { key: undefined, label: "전체" },
    ...plans.map((p) => ({ key: p.id, label: p.title })),
    ...(hasLoose ? [{ key: NO_PLAN, label: "계획 없는 추억" }] : []),
  ];

  return (
    <Page>
      <TopBar title="추억 보관함" right={<NewPostMenu groupId={groupId} variant="button" />} />

      <div className="flex items-center gap-2">
        <nav aria-label="계획 이름으로 거르기" className="-ml-5 flex min-w-0 grow gap-2 overflow-x-auto pb-1 pl-5 [scrollbar-width:none] lg:ml-0 lg:pl-0 [&::-webkit-scrollbar]:hidden">
          {chips.length > 1 &&
            chips.map((c) => {
              const on = c.key === active;
              return (
                <Link
                  key={c.key ?? "all"}
                  href={href({ plan: c.key, view })}
                  aria-current={on ? "true" : undefined}
                  className={`flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] no-underline ${on ? "bg-fg font-bold text-bg" : "border border-line-strong font-medium text-fg-2"}`}
                >
                  {c.label}
                </Link>
              );
            })}
        </nav>
        <nav aria-label="보기 방식" className="mb-1 flex shrink-0 rounded-[10px] bg-surface-2 p-[3px]">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={href({ plan: active, view: v.key })}
              aria-label={v.label}
              aria-current={view === v.key ? "true" : undefined}
              className={`flex size-8 items-center justify-center rounded-lg ${view === v.key ? "bg-surface text-fg" : "text-fg-3"}`}
            >
              <Icon name={v.icon} size={17} />
            </Link>
          ))}
        </nav>
      </div>

      {feed.length === 0 && (
        <p className="m-0 rounded-[18px] bg-surface px-4 py-10 text-center text-sm text-fg-2">계획이 없어도 괜찮아요.<br />사진 · 영상과 한 줄로 추억을 남겨 보세요</p>
      )}

      {view === "feed" ? (
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-3">
          {feed.map((h) => (
            <HistoryCard
              key={h.id}
              h={h}
              square
              groupId={groupId}
              viewer={{ id: user.id, leader: isLeader(role) }}
              plan={h.plan ? { href: `${g}/plans/${h.plan.id}`, title: h.plan.title } : null}
            />
          ))}
        </div>
      ) : (
        <div className={`grid ${view === "grid2" ? "grid-cols-2 gap-2" : "grid-cols-3 gap-1"}`}>
          {feed.map((h) => {
            const cover = h.media[0];
            return (
              <Link
                key={h.id}
                href={`${href({ plan: active })}#h-${h.id}`}
                aria-label={`${h.plan?.title ?? "추억"} · ${h.user?.name ?? "탈퇴한 멤버"}`}
                className={`relative block aspect-square overflow-hidden text-fg no-underline ${view === "grid2" ? "rounded-xl" : "rounded-md"} ${cover ? "bg-surface-2" : tint(h.id)}`}
              >
                {cover?.kind === "VIDEO" ? (
                  <video src={`${mediaUrl(cover.id)}#t=0.1`} muted playsInline preload="metadata" className="size-full object-cover" />
                ) : cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(cover.id)} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                  <span className={`line-clamp-5 p-2.5 font-medium leading-snug ${view === "grid2" ? "text-sm" : "text-xs"}`}>{h.text}</span>
                )}
                {h.pinnedAt && (
                  <span className="absolute left-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><Icon name="tack" size={13} stroke={2.4} /></span>
                )}
                {h.media.length > 1 ? (
                  <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><Icon name="copy" size={13} stroke={2.4} /></span>
                ) : cover?.kind === "VIDEO" ? (
                  <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"><Icon name="video" size={13} stroke={2.4} /></span>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}

      <NewPostMenu groupId={groupId} variant="fab" />
    </Page>
  );
}
