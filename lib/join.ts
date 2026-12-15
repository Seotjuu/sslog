import "server-only";
import { db } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";

export type JoinResult =
  | { status: "notfound" }
  | { status: "member" | "joined" | "requested"; group: { id: string; name: string } };

/**
 * 초대코드로 그룹 들어가기 (코드 입력 · 초대 링크 공통)
 * - 페이지 렌더 중에도 부르므로 revalidatePath는 부르지 않음 (서버 액션 쪽에서 처리)
 * - 이미 멤버면 그대로, 공개 그룹은 바로 멤버, 비공개 그룹은 가입 요청만 남기고 그룹장 승인을 기다림
 */
export async function joinByCode(userId: string, code: string): Promise<JoinResult> {
  const group = await db.group.findUnique({ where: { inviteCode: code }, select: { id: true, name: true, private: true } });
  if (!group) return { status: "notfound" };
  const g = { id: group.id, name: group.name };
  const already = await db.membership.findUnique({ where: { userId_groupId: { userId, groupId: group.id } }, select: { id: true } });
  if (already) return { status: "member", group: g };
  if (group.private) {
    await db.joinRequest.upsert({
      where: { userId_groupId: { userId, groupId: group.id } },
      update: {},
      create: { userId, groupId: group.id },
    });
    return { status: "requested", group: g };
  }
  await db.membership.upsert({
    where: { userId_groupId: { userId, groupId: group.id } },
    update: {},
    create: { userId, groupId: group.id, role: Role.MEMBER },
  });
  // 혹시 남아 있던 가입 요청 정리 (비공개였다가 공개로 바뀐 경우)
  await db.joinRequest.deleteMany({ where: { userId, groupId: group.id } });
  return { status: "joined", group: g };
}
