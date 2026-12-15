import Link from "next/link";
import { Page } from "@/components/nav/AppShell";
import { NewPostMenu } from "@/components/NewPostMenu";
import { tint } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { homeData, mediaSummary, myProgress } from "@/lib/queries";
import { isLeader } from "@/lib/roles";
import { getSessionUserId, requireMember } from "@/lib/session";
import { ddayLabel, formatDateTime, formatShort, kst, planPhase } from "@/lib/time";
import { Calendar } from "./Calendar";

export async function generateMetadata({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const g = await db.group.findUnique({ where: { id: groupId }, select: { name: true } });
  return { title: g?.name ?? "홈" };
}

export default async function GroupHome({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ view?: string }> }) {
  const { groupId } = await params;
  const { view } = await searchParams;
  // 권한 확인과 데이터 읽기를 동시에 (멤버가 아니면 requireMember가 404로 끊어서 데이터는 안 나감)
  const [{ group, role }, { upcoming, recent }, calendarPlans, requestCount] = await Promise.all([
    requireMember(groupId),
    getSessionUserId().then((uid) => homeData(groupId, uid ?? "")),
    // 캘린더용: 앞뒤 넉넉히 계획 목록
    db.plan.findMany({
      where: { groupId, startsAt: { gte: new Date(Date.now() - 400 * 86400_000), lte: new Date(Date.now() + 400 * 86400_000) } },
      orderBy: { startsAt: "asc" },
      select: { id: true, title: true, startsAt: true, place: true },
    }),
    db.joinRequest.count({ where: { groupId } }),
  ]);
  const pendingJoins = isLeader(role) ? requestCount : 0;
  const g = `/g/${groupId}`;
  const today = upcoming.find((p) => planPhase(p.startsAt) === "today");
  const next = upcoming.find((p) => planPhase(p.startsAt) === "prep");
  const rest = upcoming.filter((p) => p !== next && p !== today);
  const canAdd = true; // 모든 멤버가 계획을 만들 수 있음
  const isCalendar = view === "calendar";

  const calItems = calendarPlans.map((p) => ({ id: p.id, title: p.title, place: p.place, iso: p.startsAt.toISOString(), phase: planPhase(p.startsAt) }));

  const header = (
    <div className="flex items-center justify-between">
      <Link href="/groups" className="flex items-center gap-1 text-fg no-underline lg:pointer-events-none">
        <h1 className="m-0 text-[22px] font-black lg:text-[28px]">{group.name}</h1>
        <Icon name="down" size={18} stroke={2.2} className="lg:hidden" />
      </Link>
      <div className="flex items-center gap-2">
        <nav aria-label="보기 방식" className="flex rounded-[10px] bg-surface-2 p-[3px] lg:hidden">
          <Link href={g} aria-current={!isCalendar ? "page" : undefined} className={`rounded-lg px-3 py-1.5 text-[13px] no-underline ${!isCalendar ? "bg-surface font-bold text-fg" : "font-medium text-fg-2"}`}>목록</Link>
          <Link href={`${g}?view=calendar`} aria-current={isCalendar ? "page" : undefined} className={`rounded-lg px-3 py-1.5 text-[13px] no-underline ${isCalendar ? "bg-surface font-bold text-fg" : "font-medium text-fg-2"}`}>캘린더</Link>
        </nav>
        {canAdd && <NewPostMenu groupId={groupId} variant="button" />}
      </div>
    </div>
  );

  const list = (
    <div className="flex flex-col gap-4 lg:gap-6">
      {pendingJoins > 0 && (
        <Link href={`${g}/manage`} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-fg no-underline">
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-accent-tint text-accent-text"><Icon name="group" size={18} /></span>
          <span className="flex grow flex-col">
            <span className="text-sm font-bold">가입 요청 {pendingJoins}건</span>
            <span className="text-xs text-fg-2">그룹 관리에서 승인하거나 거절할 수 있어요</span>
          </span>
          <Icon name="next" size={18} stroke={2.2} className="text-fg-3" />
        </Link>
      )}
      {today && (
        <Link href={`${g}/plans/${today.id}`} className="flex items-center gap-3 rounded-[14px] bg-accent-tint px-3.5 py-3 text-fg no-underline">
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-accent text-on-accent"><Icon name="camera" size={18} /></span>
          <span className="flex grow flex-col">
            <span className="text-xs font-bold text-accent-text">오늘의 계획 · {today.title}</span>
            <span className="text-sm font-bold">오늘의 히스토리를 남겨주세요</span>
          </span>
          <Icon name="next" size={18} stroke={2.2} className="text-accent-text" />
        </Link>
      )}

      <section className="flex flex-col gap-2.5">
        <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">다가오는 계획</h2>
        {!next && rest.length === 0 && (
          <div className="flex flex-col items-center gap-1 rounded-[18px] bg-surface px-4 py-8 text-center">
            <span className="text-[15px] font-bold">아직 다가오는 계획이 없어요</span>
            <span className="text-[13px] text-fg-2">{canAdd ? "+ 버튼으로 첫 계획이나 추억을 남겨 보세요" : ""}</span>
          </div>
        )}
        {next && <NextCard plan={next} href={`${g}/plans/${next.id}`} />}
        {rest.map((p) => {
          const k = kst(p.startsAt);
          return (
            <Link key={p.id} href={`${g}/plans/${p.id}`} className="flex items-center gap-3 rounded-[14px] bg-surface px-3.5 py-3 text-fg no-underline">
              <span className="flex w-11 flex-col items-center border-r border-line pr-3">
                <span className="text-[11px] text-fg-2">{k.m}월</span>
                <span className="text-xl font-black leading-tight">{k.d}</span>
              </span>
              <span className="flex min-w-0 grow flex-col gap-0.5">
                <span className="truncate text-[15px] font-bold">{p.title}</span>
                <span className="text-xs text-fg-2">{[p.place, `참여 ${p._count.participants}명`].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-xs font-bold text-accent-text">{ddayLabel(p.startsAt)}</span>
            </Link>
          );
        })}
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">최근 추억</h2>
        </div>
        {recent.length === 0 ? (
          <p className="m-0 rounded-[14px] bg-surface px-4 py-5 text-center text-[13px] text-fg-2">지난 계획이 생기면 여기에 모여요</p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-4">
            {recent.slice(0, 4).map((p, i) => {
              const s = mediaSummary(p.histories);
              return (
                <Link key={p.id} href={`${g}/plans/${p.id}`} className={`relative flex h-28 flex-col justify-end overflow-hidden rounded-xl p-2.5 no-underline lg:h-36 ${tint(p.id)} ${i === 3 ? "hidden lg:flex" : ""}`}>
                  {s.cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(s.cover)} alt="" className="absolute inset-0 size-full object-cover" />
                  )}
                  <span className={`relative flex flex-col ${s.cover ? "rounded-lg bg-black/45 px-1.5 py-1 text-white" : "text-fg"}`}>
                    <span className="truncate text-xs font-bold">{p.title}</span>
                    <span className={`text-[11px] ${s.cover ? "text-white/85" : "text-fg-2"}`}>{formatShort(p.startsAt)} · {s.images + s.videos}개</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  return (
    <Page wide>
      {header}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className={`min-w-0 grow ${isCalendar ? "hidden lg:block" : ""}`}>{list}</div>
        <div className={`lg:w-[340px] lg:shrink-0 ${isCalendar ? "" : "hidden lg:block"}`}>
          <Calendar groupId={groupId} plans={calItems} />
        </div>
      </div>
      {canAdd && <NewPostMenu groupId={groupId} variant="fab" />}
    </Page>
  );
}

type NextPlan = Awaited<ReturnType<typeof homeData>>["upcoming"][number];

function NextCard({ plan, href }: { plan: NextPlan; href: string }) {
  const { total, done } = myProgress(plan);
  return (
    <Link href={href} className="flex flex-col gap-3.5 rounded-[18px] bg-accent p-[18px] text-on-accent no-underline lg:p-[22px]">
      <span className="flex items-start justify-between gap-3">
        <span className="flex flex-col gap-1">
          <span className="text-xs text-on-accent-2">{[formatDateTime(plan.startsAt), plan.place].filter(Boolean).join(" · ")}</span>
          <span className="text-xl font-black lg:text-2xl">{plan.title}</span>
        </span>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-on-accent px-2.5 py-1 text-[13px] font-black text-accent">{ddayLabel(plan.startsAt)}</span>
      </span>
      {total > 0 && (
        <span className="flex flex-col gap-1.5">
          <span className="flex justify-between text-xs text-on-accent-2"><span>내 준비물</span><span>{done} / {total}</span></span>
          <span className="bg-track block h-1.5 rounded-full">
            <span className="block h-1.5 rounded-full bg-on-accent" style={{ width: `${Math.round((done / total) * 100)}%` }} />
          </span>
        </span>
      )}
      <span className="text-xs text-on-accent-2">참여 {plan._count.participants}명{plan.notice ? " · 공지 1" : ""} · 메모 {plan._count.memos}</span>
    </Link>
  );
}
