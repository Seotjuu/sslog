"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canDeletePlan, canEditPlan, isLeader } from "@/lib/roles";
import { requireMember, requirePlanMember } from "@/lib/session";
import { fromKstInput } from "@/lib/time";
import type { FormState } from "./groups";

type PlanInput = {
  title: string;
  startsAt: Date;
  place: string | null;
  notice: string | null;
  notifyMinutes: number | null;
  participantIds: string[];
  items: string[];
};

function readPlan(formData: FormData): PlanInput | { error: string } {
  const title = String(formData.get("title") ?? "").trim().slice(0, 40);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "") || "12:00";
  if (!title) return { error: "제목을 입력해 주세요." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "날짜를 골라 주세요." };
  const notifyOn = formData.get("notify") === "on";
  const notifyTime = String(formData.get("notifyTime") ?? "10:00");
  const [nh, nm] = notifyTime.split(":").map(Number);
  return {
    title,
    startsAt: fromKstInput(date, time),
    place: String(formData.get("place") ?? "").trim().slice(0, 60) || null,
    notice: String(formData.get("notice") ?? "").trim().slice(0, 500) || null,
    notifyMinutes: notifyOn ? (nh || 0) * 60 + (nm || 0) : null,
    participantIds: formData.getAll("participants").map(String),
    items: formData.getAll("items").map((v) => String(v).trim().slice(0, 40)).filter(Boolean).slice(0, 30),
  };
}

async function validParticipants(groupId: string, ids: string[], selfId: string) {
  const members = await db.membership.findMany({ where: { groupId, userId: { in: [...ids, selfId] } }, select: { userId: true } });
  return [...new Set(members.map((m) => m.userId))];
}

export async function createPlan(groupId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireMember(groupId);
  const input = readPlan(formData);
  if ("error" in input) return input;
  const participants = await validParticipants(groupId, input.participantIds, user.id);
  const plan = await db.plan.create({
    data: {
      groupId,
      title: input.title,
      startsAt: input.startsAt,
      place: input.place,
      notice: input.notice,
      notifyMinutes: input.notifyMinutes,
      createdById: user.id,
      participants: { create: participants.map((userId) => ({ userId })) },
      items: { create: input.items.map((text, order) => ({ text, order })) },
    },
  });
  revalidatePath(`/g/${groupId}`);
  redirect(`/g/${groupId}/plans/${plan.id}`);
}

export async function updatePlan(planId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, role, plan } = await requirePlanMember(planId);
  const participantsNow = await db.planParticipant.findMany({ where: { planId }, select: { userId: true } });
  if (!canEditPlan(role, user.id, { participants: participantsNow })) return { error: "이 계획의 참여자만 고칠 수 있어요." };
  const input = readPlan(formData);
  if ("error" in input) return input;
  const participants = await validParticipants(plan.groupId, input.participantIds, user.id);
  const existing = await db.planItem.findMany({ where: { planId } });
  const keep = existing.filter((it) => input.items.includes(it.text));
  const removed = existing.filter((it) => !input.items.includes(it.text));
  const added = input.items.filter((t) => !existing.some((it) => it.text === t));
  await db.$transaction([
    db.plan.update({
      where: { id: planId },
      data: { title: input.title, startsAt: input.startsAt, place: input.place, notice: input.notice, notifyMinutes: input.notifyMinutes },
    }),
    db.planParticipant.deleteMany({ where: { planId } }),
    db.planParticipant.createMany({ data: participants.map((userId) => ({ planId, userId })) }),
    db.planItem.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } }),
    db.planItem.createMany({ data: added.map((text, i) => ({ planId, text, order: keep.length + i })) }),
  ]);
  revalidatePath(`/g/${plan.groupId}`, "layout");
  redirect(`/g/${plan.groupId}/plans/${planId}`);
}

export async function deletePlan(planId: string) {
  const { user, role, plan } = await requirePlanMember(planId);
  const full = await db.plan.findUnique({ where: { id: planId }, select: { createdById: true } });
  if (!full || !canDeletePlan(role, user.id, full)) return;
  await db.plan.delete({ where: { id: planId } });
  revalidatePath(`/g/${plan.groupId}`, "layout");
  redirect(`/g/${plan.groupId}`);
}

// ───────── 준비물 · 메모 (모든 멤버) ─────────

export async function togglePlanItem(itemId: string) {
  const item = await db.planItem.findUnique({ where: { id: itemId }, select: { planId: true } });
  if (!item) return;
  const { user, plan } = await requirePlanMember(item.planId);
  const key = { itemId_userId: { itemId, userId: user.id } };
  const checked = await db.planItemCheck.findUnique({ where: key });
  if (checked) await db.planItemCheck.delete({ where: key });
  else await db.planItemCheck.create({ data: { itemId, userId: user.id } });
  revalidatePath(`/g/${plan.groupId}/plans/${item.planId}`);
}

export async function addPersonalItem(planId: string, formData: FormData) {
  const { user, plan } = await requirePlanMember(planId);
  const text = String(formData.get("text") ?? "").trim().slice(0, 40);
  if (!text) return;
  await db.personalItem.create({ data: { planId, userId: user.id, text } });
  revalidatePath(`/g/${plan.groupId}/plans/${planId}`);
}

export async function togglePersonalItem(id: string) {
  const item = await db.personalItem.findUnique({ where: { id } });
  if (!item) return;
  const { user, plan } = await requirePlanMember(item.planId);
  if (item.userId !== user.id) return;
  await db.personalItem.update({ where: { id }, data: { done: !item.done } });
  revalidatePath(`/g/${plan.groupId}/plans/${item.planId}`);
}

export async function deletePersonalItem(id: string) {
  const item = await db.personalItem.findUnique({ where: { id } });
  if (!item) return;
  const { user, plan } = await requirePlanMember(item.planId);
  if (item.userId !== user.id) return;
  await db.personalItem.delete({ where: { id } });
  revalidatePath(`/g/${plan.groupId}/plans/${item.planId}`);
}

export async function addMemo(planId: string, formData: FormData) {
  const { user, plan } = await requirePlanMember(planId);
  const text = String(formData.get("text") ?? "").trim().slice(0, 300);
  if (!text) return;
  await db.memo.create({ data: { planId, userId: user.id, text } });
  revalidatePath(`/g/${plan.groupId}/plans/${planId}`);
}

export async function deleteMemo(id: string) {
  const memo = await db.memo.findUnique({ where: { id } });
  if (!memo) return;
  const { user, role, plan } = await requirePlanMember(memo.planId);
  if (memo.userId !== user.id && !isLeader(role)) return;
  await db.memo.delete({ where: { id } });
  revalidatePath(`/g/${plan.groupId}/plans/${memo.planId}`);
}
