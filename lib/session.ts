import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** 로그인한 사용자 (DB 최신 값). 없으면 null */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** 그룹 멤버만 통과. 아니면 404 */
export const requireMember = cache(async (groupId: string) => {
  const user = await requireUser();
  const membership = await db.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
    include: { group: true },
  });
  if (!membership) notFound();
  return { user, membership, group: membership.group, role: membership.role };
});

/** 계획이 속한 그룹의 멤버만 통과 */
export async function requirePlanMember(planId: string) {
  const plan = await db.plan.findUnique({ where: { id: planId }, select: { id: true, groupId: true, startsAt: true } });
  if (!plan) notFound();
  const ctx = await requireMember(plan.groupId);
  return { ...ctx, plan };
}
