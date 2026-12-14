import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

// 첫 진입: 로그인 안 했으면 로그인, 그룹이 있으면 마지막으로 본 그룹 홈, 없으면 그룹 선택
export default async function Index() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const last = await db.membership.findFirst({ where: { userId: user.id }, orderBy: { lastVisitedAt: "desc" }, select: { groupId: true } });
  redirect(last ? `/g/${last.groupId}` : "/groups");
}
