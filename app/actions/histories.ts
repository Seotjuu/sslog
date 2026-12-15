"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isLeader } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { deleteFile } from "@/lib/storage";

const MAX_PINNED = 3;

type Result = { error?: string };

/** 삭제: 올린 사람 · 그룹장 */
export async function deleteHistory(historyId: string): Promise<Result> {
  const history = await db.history.findUnique({ where: { id: historyId }, include: { media: true } });
  if (!history) return { error: "이미 지워진 게시물이에요." };
  const { user, role } = await requireMember(history.groupId);
  if (history.userId !== user.id && !isLeader(role)) return { error: "올린 사람이나 그룹장만 지울 수 있어요." };
  await db.history.delete({ where: { id: historyId } });
  await Promise.all(history.media.map((m) => deleteFile(m.storageKey)));
  revalidatePath(`/g/${history.groupId}`, "layout");
  return {};
}

/** 고정 / 고정 해제: 그룹 멤버 누구나, 그룹당 3개까지 */
export async function togglePin(historyId: string): Promise<Result> {
  const history = await db.history.findUnique({ where: { id: historyId }, select: { groupId: true, pinnedAt: true } });
  if (!history) return { error: "게시물을 찾지 못했어요." };
  await requireMember(history.groupId);
  if (!history.pinnedAt) {
    const pinned = await db.history.count({ where: { groupId: history.groupId, pinnedAt: { not: null } } });
    if (pinned >= MAX_PINNED) return { error: `고정은 ${MAX_PINNED}개까지 할 수 있어요. 다른 고정을 먼저 풀어 주세요.` };
  }
  await db.history.update({ where: { id: historyId }, data: { pinnedAt: history.pinnedAt ? null : new Date() } });
  revalidatePath(`/g/${history.groupId}`, "layout");
  return {};
}
