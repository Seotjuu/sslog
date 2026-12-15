import "server-only";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { dayDiff } from "@/lib/time";

export type UploadTarget = { planId: string } | { groupId: string };

export type UploadContext = { userId: string; groupId: string; planId: string | null; prefix: string };

/**
 * 히스토리 · 추억을 남길 수 있는지.
 * - 계획 히스토리: 로그인 · 그룹 멤버 · 약속 당일 이후
 * - 추억(계획 없음): 로그인 · 그룹 멤버
 */
export async function historyUploadContext(target: UploadTarget): Promise<UploadContext | { error: string; status: number }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "로그인이 필요해요.", status: 401 };

  let groupId: string;
  let planId: string | null = null;
  if ("planId" in target) {
    const plan = await db.plan.findUnique({ where: { id: target.planId }, select: { groupId: true, startsAt: true } });
    if (!plan) return { error: "계획을 찾지 못했어요.", status: 404 };
    if (dayDiff(plan.startsAt) > 0) return { error: "약속 당일부터 히스토리를 남길 수 있어요.", status: 400 };
    groupId = plan.groupId;
    planId = target.planId;
  } else {
    groupId = target.groupId;
  }

  const member = await db.membership.findUnique({ where: { userId_groupId: { userId, groupId } }, select: { id: true } });
  if (!member) return { error: "이 그룹의 멤버만 남길 수 있어요.", status: 403 };
  return { userId, groupId, planId, prefix: uploadPrefix(groupId, planId, userId) };
}

/** 저장소 경로: 그룹/계획(또는 memories)/사용자/ */
export function uploadPrefix(groupId: string, planId: string | null, userId: string) {
  return `${groupId}/${planId ?? "memories"}/${userId}/`;
}
