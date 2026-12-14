import "server-only";
import { db } from "@/lib/db";

/** 홈: 다가오는 계획(오늘 포함)과 지난 계획 + 미디어 요약 */
export async function homeData(groupId: string, userId: string) {
  const startOfTodayKst = (() => {
    const now = new Date();
    const k = new Date(now.getTime() + 9 * 3600_000);
    return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - 9 * 3600_000);
  })();

  const [upcoming, recent] = await Promise.all([
    db.plan.findMany({
      where: { groupId, startsAt: { gte: startOfTodayKst } },
      orderBy: { startsAt: "asc" },
      take: 20,
      include: {
        _count: { select: { participants: true, memos: true, items: true } },
        items: { select: { id: true, checks: { where: { userId }, select: { userId: true } } } },
        personalItems: { where: { userId }, select: { done: true } },
      },
    }),
    db.plan.findMany({
      where: { groupId, startsAt: { lt: startOfTodayKst } },
      orderBy: { startsAt: "desc" },
      take: 6,
      include: { histories: { select: { media: { select: { id: true, kind: true }, orderBy: { order: "asc" } } } } },
    }),
  ]);
  return { upcoming, recent, startOfTodayKst };
}

export function myProgress(plan: { items: { checks: unknown[] }[]; personalItems: { done: boolean }[] }) {
  const total = plan.items.length + plan.personalItems.length;
  const done = plan.items.filter((i) => i.checks.length > 0).length + plan.personalItems.filter((p) => p.done).length;
  return { total, done };
}

export function mediaSummary(histories: { media: { id: string; kind: "IMAGE" | "VIDEO" }[] }[]) {
  const all = histories.flatMap((h) => h.media);
  const images = all.filter((m) => m.kind === "IMAGE");
  const videos = all.filter((m) => m.kind === "VIDEO");
  return { cover: images[0]?.id ?? null, images: images.length, videos: videos.length };
}
