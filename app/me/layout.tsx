import { AppShell } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

// 프로필은 그룹과 상관없는 화면이라, 마지막으로 본 그룹을 기준으로 메뉴를 보여줌
export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const last = await db.membership.findFirst({
    where: { userId: user.id },
    orderBy: { lastVisitedAt: "desc" },
    include: { group: { include: { _count: { select: { memberships: true } } } } },
  });
  return (
    <AppShell
      user={user}
      role={last?.role ?? null}
      group={last ? { id: last.group.id, name: last.group.name, memberCount: last.group._count.memberships } : null}
    >
      {children}
    </AppShell>
  );
}
