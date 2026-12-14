"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/enums";
import { newInviteCode, normalizeCode } from "@/lib/invite";
import { isLeader } from "@/lib/roles";
import { requireMember, requireUser } from "@/lib/session";

export type FormState = { error?: string; ok?: string } | undefined;

export async function joinGroup(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const code = normalizeCode(String(formData.get("code") ?? ""));
  if (code.length !== 6) return { error: "초대코드 6자리를 입력해 주세요." };
  const group = await db.group.findUnique({ where: { inviteCode: code } });
  if (!group) return { error: "이 코드의 그룹을 찾지 못했어요. 다시 확인해 주세요." };
  await db.membership.upsert({
    where: { userId_groupId: { userId: user.id, groupId: group.id } },
    update: { lastVisitedAt: new Date() },
    create: { userId: user.id, groupId: group.id, role: Role.MEMBER },
  });
  redirect(`/g/${group.id}`);
}

export async function createGroup(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 20);
  if (!name) return { error: "그룹 이름을 입력해 주세요." };
  const group = await db.group.create({
    data: {
      name,
      inviteCode: await newInviteCode(),
      createdById: user.id,
      memberships: { create: { userId: user.id, role: Role.LEADER } },
    },
  });
  redirect(`/g/${group.id}`);
}

export async function renameGroup(groupId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { role } = await requireMember(groupId);
  if (!isLeader(role)) return { error: "그룹장만 이름을 바꿀 수 있어요." };
  const name = String(formData.get("name") ?? "").trim().slice(0, 20);
  if (!name) return { error: "그룹 이름을 입력해 주세요." };
  await db.group.update({ where: { id: groupId }, data: { name } });
  revalidatePath(`/g/${groupId}`, "layout");
  return { ok: "그룹 이름을 바꿨어요." };
}

export async function changeRole(groupId: string, userId: string, role: "WRITER" | "MEMBER") {
  const ctx = await requireMember(groupId);
  if (!isLeader(ctx.role) || userId === ctx.user.id) return;
  await db.membership.update({ where: { userId_groupId: { userId, groupId } }, data: { role } });
  revalidatePath(`/g/${groupId}/manage`);
}

export async function transferLeader(groupId: string, userId: string) {
  const ctx = await requireMember(groupId);
  if (!isLeader(ctx.role) || userId === ctx.user.id) return;
  await db.$transaction([
    db.membership.update({ where: { userId_groupId: { userId, groupId } }, data: { role: Role.LEADER } }),
    db.membership.update({ where: { userId_groupId: { userId: ctx.user.id, groupId } }, data: { role: Role.WRITER } }),
  ]);
  revalidatePath(`/g/${groupId}`, "layout");
}

export async function removeMember(groupId: string, userId: string) {
  const ctx = await requireMember(groupId);
  if (!isLeader(ctx.role) || userId === ctx.user.id) return;
  await db.membership.delete({ where: { userId_groupId: { userId, groupId } } });
  revalidatePath(`/g/${groupId}/manage`);
}

export async function leaveGroup(groupId: string): Promise<FormState> {
  const ctx = await requireMember(groupId);
  const count = await db.membership.count({ where: { groupId } });
  if (isLeader(ctx.role) && count > 1) return { error: "그룹장을 다른 멤버에게 넘긴 뒤에 나갈 수 있어요." };
  if (count <= 1) {
    await db.group.delete({ where: { id: groupId } });
  } else {
    await db.membership.delete({ where: { id: ctx.membership.id } });
  }
  redirect("/groups");
}
