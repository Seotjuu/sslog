import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { IMAGE_TYPES, MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_TYPES } from "@/lib/media";
import { deleteFile, saveFile } from "@/lib/storage";
import { dayDiff } from "@/lib/time";

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** 히스토리 작성: 글 + 사진 · 영상 (multipart). 영상 길이는 브라우저가 읽은 값을 함께 보냄 */
export async function POST(req: Request, { params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("로그인이 필요해요.", 401);

  const plan = await db.plan.findUnique({ where: { id: planId }, select: { groupId: true, startsAt: true } });
  if (!plan) return fail("계획을 찾지 못했어요.", 404);
  const member = await db.membership.findUnique({ where: { userId_groupId: { userId, groupId: plan.groupId } } });
  if (!member) return fail("이 그룹의 멤버만 남길 수 있어요.", 403);
  if (dayDiff(plan.startsAt) > 0) return fail("약속 당일부터 히스토리를 남길 수 있어요.");

  const form = await req.formData();
  const text = String(form.get("text") ?? "").trim().slice(0, 1000);
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const durations = form.getAll("durations").map((d) => Number(d));
  if (!text && files.length === 0) return fail("글이나 사진 · 영상을 하나 이상 넣어 주세요.");
  if (files.length > MAX_FILES) return fail(`사진 · 영상은 ${MAX_FILES}개까지 올릴 수 있어요.`);

  const prepared: { file: File; kind: "IMAGE" | "VIDEO"; ext: string; duration: number | null }[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (IMAGE_TYPES[file.type]) {
      if (file.size > MAX_IMAGE_BYTES) return fail(`사진은 한 장에 ${MAX_IMAGE_BYTES / 1024 / 1024}MB까지 올릴 수 있어요.`);
      prepared.push({ file, kind: "IMAGE", ext: IMAGE_TYPES[file.type], duration: null });
    } else if (VIDEO_TYPES[file.type]) {
      const duration = durations[i];
      if (!Number.isFinite(duration) || duration <= 0) return fail("영상 길이를 확인하지 못했어요. 다른 영상으로 시도해 주세요.");
      if (duration > MAX_VIDEO_SECONDS + 0.5) return fail("영상은 1분 이하만 올릴 수 있어요.");
      if (file.size > MAX_VIDEO_BYTES) return fail(`영상은 ${MAX_VIDEO_BYTES / 1024 / 1024}MB까지 올릴 수 있어요.`);
      prepared.push({ file, kind: "VIDEO", ext: VIDEO_TYPES[file.type], duration });
    } else {
      return fail("사진(JPG · PNG · HEIC · WEBP)이나 영상(MP4 · MOV)만 올릴 수 있어요.");
    }
  }

  const history = await db.history.create({ data: { planId, userId, text: text || null } });
  const saved: string[] = [];
  try {
    for (let i = 0; i < prepared.length; i++) {
      const p = prepared[i];
      const key = `${plan.groupId}/${planId}/${history.id}/${randomUUID()}.${p.ext}`;
      await saveFile(key, new Uint8Array(await p.file.arrayBuffer()));
      saved.push(key);
      await db.media.create({
        data: { historyId: history.id, kind: p.kind, storageKey: key, mime: p.file.type, size: p.file.size, durationSec: p.duration, order: i },
      });
    }
  } catch (e) {
    await db.history.delete({ where: { id: history.id } });
    await Promise.all(saved.map(deleteFile));
    console.error(e);
    return fail("업로드 중 문제가 생겼어요. 다시 시도해 주세요.", 500);
  }

  revalidatePath(`/g/${plan.groupId}`, "layout");
  return NextResponse.json({ ok: true, url: `/g/${plan.groupId}/plans/${planId}` });
}
