"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { db } from "@/lib/db";
import { isLeader } from "@/lib/roles";
import { requirePlanMember, requireUser } from "@/lib/session";
import { deleteFile, deletePrefix } from "@/lib/storage";
import { THEME_COOKIE, THEME_IDS } from "@/lib/themes";
import type { FormState } from "./groups";

export async function updateName(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 20);
  if (!name) return { error: "이름을 입력해 주세요." };
  await db.user.update({ where: { id: user.id }, data: { name, nameEdited: true } });
  revalidatePath("/", "layout");
  return { ok: "이름을 바꿨어요." };
}

export async function resetToKakao() {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: { name: user.kakaoName ?? user.name, image: user.kakaoImage, nameEdited: false, imageEdited: false },
  });
  revalidatePath("/", "layout");
}

export async function setTheme(theme: string) {
  if (!THEME_IDS.has(theme)) return;
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { theme } });
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}

export async function deleteHistory(historyId: string) {
  const history = await db.history.findUnique({ where: { id: historyId }, include: { media: true } });
  if (!history) return;
  const { user, role, plan } = await requirePlanMember(history.planId);
  if (history.userId !== user.id && !isLeader(role)) return;
  await db.history.delete({ where: { id: historyId } });
  await Promise.all(history.media.map((m) => deleteFile(m.storageKey)));
  revalidatePath(`/g/${plan.groupId}`, "layout");
}

/** 탈퇴: 그룹장이면 먼저 위임해야 함. 히스토리 글은 '탈퇴한 멤버'로 남고, 사진 · 영상 삭제는 선택 */
export async function withdraw(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (formData.get("agree") !== "on") return { error: "안내를 확인했다고 체크해 주세요." };
  const leading = await db.membership.findMany({ where: { userId: user.id, role: "LEADER" }, include: { group: { include: { _count: { select: { memberships: true } } } } } });
  const blocking = leading.filter((m) => m.group._count.memberships > 1);
  if (blocking.length) return { error: `'${blocking[0].group.name}' 그룹장을 넘긴 뒤에 탈퇴할 수 있어요.` };

  if (formData.get("deleteMedia") === "on") {
    const media = await db.media.findMany({ where: { history: { userId: user.id } } });
    await db.media.deleteMany({ where: { id: { in: media.map((m) => m.id) } } });
    await Promise.all(media.map((m) => deleteFile(m.storageKey)));
  }
  // 혼자 남은 그룹은 함께 삭제
  const solo = leading.map((m) => m.groupId);
  await db.group.deleteMany({ where: { id: { in: solo } } });
  await Promise.all(solo.map((id) => deletePrefix(id)));
  await db.user.delete({ where: { id: user.id } });
  (await cookies()).delete(THEME_COOKIE);
  await signOut({ redirect: false });
  redirect("/login?bye=1");
}
