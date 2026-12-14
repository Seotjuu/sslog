import "server-only";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { dayDiff } from "@/lib/time";

/** 히스토리를 남길 수 있는지: 로그인 · 그룹 멤버 · 약속 당일 이후 */
export async function historyUploadContext(planId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "로그인이 필요해요.", status: 401 } as const;
  const plan = await db.plan.findUnique({ where: { id: planId }, select: { groupId: true, startsAt: true } });
  if (!plan) return { error: "계획을 찾지 못했어요.", status: 404 } as const;
  const member = await db.membership.findUnique({ where: { userId_groupId: { userId, groupId: plan.groupId } }, select: { id: true } });
  if (!member) return { error: "이 그룹의 멤버만 남길 수 있어요.", status: 403 } as const;
  if (dayDiff(plan.startsAt) > 0) return { error: "약속 당일부터 히스토리를 남길 수 있어요.", status: 400 } as const;
  return { userId, groupId: plan.groupId, planId, prefix: `${plan.groupId}/${planId}/${userId}/` } as const;
}
