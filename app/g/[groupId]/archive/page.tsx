import type { Metadata } from "next";
import Link from "next/link";
import { Page, TopBar } from "@/components/nav/AppShell";
import { tint } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { mediaSummary } from "@/lib/queries";
import { requireMember } from "@/lib/session";
import { formatShort, kst } from "@/lib/time";

export const metadata: Metadata = { title: "추억 보관함" };

export default async function ArchivePage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ view?: string; year?: string }> }) {
  const { groupId } = await params;
  const { view = "timeline", year } = await searchParams;
  await requireMember(groupId);
  const g = `/g/${groupId}`;
  const startOfToday = (() => { const k = kst(new Date()); return new Date(Date.UTC(k.y, k.m - 1, k.d) - 9 * 3600_000); })();

  const tabs = (
    <nav aria-label="보기 방식" className="hidden rounded-xl bg-surface-2 p-1 lg:flex">
      {[["timeline", "타임라인"], ["album", "앨범"], ["video", "동영상"]].map(([k, l]) => (
        <Link key={k} href={k === "timeline" ? `${g}/archive` : `${g}/archive?view=${k}`} aria-current={view === k ? "page" : undefined} className={`flex h-9 items-center rounded-[9px] px-4 text-sm no-underline ${view === k ? "bg-surface font-bold text-fg" : "font-medium text-fg-2"}`}>{l}</Link>
      ))}
    </nav>
  );

  if (view === "album" || view === "video") {
    const media = await db.media.findMany({
      where: { kind: view === "album" ? "IMAGE" : "VIDEO", history: { plan: { groupId } } },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: { history: { select: { planId: true, plan: { select: { title: true, startsAt: true } } } } },
    });
    return (
      <Page wide>
        <TopBar title={view === "album" ? "앨범" : "동영상"} right={tabs} />
        {media.length === 0 ? (
          <Empty text={view === "album" ? "아직 올라온 사진이 없어요" : "아직 올라온 영상이 없어요"} />
        ) : (
          <div className="grid grid-cols-3 gap-1 lg:grid-cols-5 lg:gap-2">
            {media.map((m) => (
              <Link key={m.id} href={`${g}/plans/${m.history.planId}`} className="relative block aspect-square overflow-hidden rounded-md bg-surface-2 lg:rounded-xl" aria-label={`${m.history.plan.title} ${formatShort(m.history.plan.startsAt)}`}>
                {m.kind === "VIDEO" ? (
                  <>
                    <video src={`${mediaUrl(m.id)}#t=0.1`} muted playsInline preload="metadata" className="size-full object-cover" />
                    <span className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      <Icon name="video" size={11} />{m.durationSec ? `0:${String(Math.round(m.durationSec)).padStart(2, "0")}` : ""}
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(m.id)} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </Link>
            ))}
          </div>
        )}
      </Page>
    );
  }

  const all = await db.plan.findMany({
    where: { groupId, startsAt: { lt: startOfToday } },
    orderBy: { startsAt: "desc" },
    include: { histories: { select: { media: { select: { id: true, kind: true }, orderBy: { order: "asc" } } } } },
  });
  const years = [...new Set(all.map((p) => kst(p.startsAt).y))];
  const y = Number(year) || years[0];
  const plans = all.filter((p) => kst(p.startsAt).y === y);
  const months = new Map<number, typeof plans>();
  for (const p of plans) { const m = kst(p.startsAt).m; months.set(m, [...(months.get(m) ?? []), p]); }
  const totals = all.reduce((acc, p) => { const s = mediaSummary(p.histories); return { images: acc.images + s.images, videos: acc.videos + s.videos }; }, { images: 0, videos: 0 });

  return (
    <Page wide>
      <TopBar title="추억 보관함" right={tabs} />
      <p className="-mt-2 m-0 px-0 text-sm text-fg-2">지난 계획 {all.length}개 · 사진 {totals.images}장 · 영상 {totals.videos}개</p>
      {years.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {years.map((yy) => (
            <Link key={yy} href={`${g}/archive?year=${yy}`} aria-current={yy === y ? "true" : undefined} className={`flex h-9 items-center rounded-full px-4 text-[13px] no-underline ${yy === y ? "bg-fg font-bold text-bg" : "border border-line-strong font-medium text-fg-2"}`}>{yy}</Link>
          ))}
        </div>
      )}
      {all.length === 0 && <Empty text="지난 계획이 생기면 연 · 월별로 여기에 쌓여요" />}
      {[...months.entries()].map(([m, list]) => (
        <section key={m} className="flex flex-col gap-3">
          <h2 className="m-0 text-[17px] font-bold">{m}월</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {list.map((p) => {
              const s = mediaSummary(p.histories);
              return (
                <Link key={p.id} href={`${g}/plans/${p.id}`} className="flex flex-col overflow-hidden rounded-[18px] bg-surface text-fg no-underline">
                  <span className={`relative block aspect-[4/3] ${tint(p.id)}`}>
                    {s.cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(s.cover)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                    )}
                    {(s.images > 0 || s.videos > 0) && (
                      <span className="absolute bottom-2 right-2 rounded-full bg-white/85 px-2 py-0.5 text-xs font-bold text-[#26262C]">
                        {[s.images && `사진 ${s.images}`, s.videos && `영상 ${s.videos}`].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5 px-3.5 pb-3.5 pt-3">
                    <span className="truncate text-[15px] font-bold">{p.title}</span>
                    <span className="truncate text-[13px] text-fg-2">{[formatShort(p.startsAt), p.place].filter(Boolean).join(" · ")}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </Page>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="m-0 rounded-[18px] bg-surface px-4 py-10 text-center text-sm text-fg-2">{text}</p>;
}
