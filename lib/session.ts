import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** 세션의 사용자 id (쿠키만 읽음, DB 안 감) */
export const getSessionUserId = cache(async () => (await auth())?.user?.id ?? null);

/** 로그인한 사용자 (DB 최신 값). 없으면 null */
export const getCurrentUser = cache(async () => {
  const id = await getSessionUserId();
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** 그룹 멤버만 통과. 아니면 404 */
// 사용자 · 멤버십 · 그룹을 한 번에 읽어 DB 왕복을 줄임 (탭 이동 속도)
export const requireMember = cache(async (groupId: string) => {
  const id = await getSessionUserId();
  if (!id) redirect("/login");
  const membership = await db.membership.findUnique({
    where: { userId_groupId: { userId: id, groupId } },
    include: { group: true, user: true },
  });
  if (!membership) {
    await requireUser(); // 탈퇴 등으로 사용자가 없으면 로그인으로
    notFound();
  }
  return { user: membership.user, membership, group: membership.group, role: membership.role };
});

/** 계획이 속한 그룹의 멤버만 통과 */
export async function requirePlanMember(planId: string) {
  const plan = await db.plan.findUnique({ where: { id: planId }, select: { id: true, groupId: true, startsAt: true } });
  if (!plan) notFound();
  const ctx = await requireMember(plan.groupId);
  return { ...ctx, plan };
}
