import { after } from "next/server";
import { AppShell } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { requireMember } from "@/lib/session";

export default async function GroupLayout({ children, params }: { children: React.ReactNode; params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const [{ user, group, role, membership }, memberCount] = await Promise.all([
    requireMember(groupId),
    db.membership.count({ where: { groupId } }),
  ]);
  // 마지막으로 본 그룹 기억 (다음 접속 시 바로 이 그룹으로). 응답을 보낸 뒤에 저장해 화면을 막지 않음
  if (Date.now() - membership.lastVisitedAt.getTime() > 60_000) {
    after(() => db.membership.update({ where: { id: membership.id }, data: { lastVisitedAt: new Date() } }));
  }
  return (
    <AppShell group={{ id: group.id, name: group.name, memberCount }} user={user} role={role}>
      {children}
    </AppShell>
  );
}
