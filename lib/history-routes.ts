import "server-only";
import { randomUUID } from "node:crypto";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { historyUploadContext, type UploadTarget } from "@/lib/history-upload";
import { IMAGE_TYPES, MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_TYPES } from "@/lib/media";
import { blobEnabled, blobInfo, deleteFile, saveFile } from "@/lib/storage";

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** 브라우저 → Vercel Blob 직접 업로드용 짧은 토큰 발급. 멤버 · 경로 · 파일 종류 · 용량을 여기서 제한 */
export async function uploadTokenRoute(req: Request, target: UploadTarget) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const ctx = await historyUploadContext(target);
        if ("error" in ctx) throw new Error(ctx.error);
        if (!pathname.startsWith(ctx.prefix) || pathname.includes("..")) throw new Error("잘못된 파일 경로");
        return {
          allowedContentTypes: [...Object.keys(IMAGE_TYPES), ...Object.keys(VIDEO_TYPES)],
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: false,
          validUntil: Date.now() + 30 * 60 * 1000,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

type Entry = { key: string; mime: string; size: number; duration: number | null };
type Checked = { kind: "IMAGE" | "VIDEO"; ext: string; duration: number | null } | { error: string };

function check(mime: string, size: number, duration: number): Checked {
  if (IMAGE_TYPES[mime]) {
    if (size > MAX_IMAGE_BYTES) return { error: `사진은 한 장에 ${MAX_IMAGE_BYTES / 1024 / 1024}MB까지 올릴 수 있어요.` };
    return { kind: "IMAGE", ext: IMAGE_TYPES[mime], duration: null };
  }
  if (VIDEO_TYPES[mime]) {
    if (!Number.isFinite(duration) || duration <= 0) return { error: "영상 길이를 확인하지 못했어요. 다른 영상으로 시도해 주세요." };
    if (duration > MAX_VIDEO_SECONDS + 0.5) return { error: "영상은 1분 이하만 올릴 수 있어요." };
    if (size > MAX_VIDEO_BYTES) return { error: `영상은 ${MAX_VIDEO_BYTES / 1024 / 1024}MB까지 올릴 수 있어요.` };
    return { kind: "VIDEO", ext: VIDEO_TYPES[mime], duration };
  }
  return { error: "사진(JPG · PNG · HEIC · WEBP)이나 영상(MP4 · MOV)만 올릴 수 있어요." };
}

/**
 * 히스토리 · 추억 작성.
 * - 배포(Blob): 브라우저가 파일을 먼저 Blob에 올리고, 여기엔 경로 목록만 JSON으로 보냄
 * - 로컬: multipart로 파일째 보냄
 * 영상 길이는 브라우저가 읽은 값을 함께 보냄.
 */
export async function createHistoryRoute(req: Request, target: UploadTarget) {
  const ctx = await historyUploadContext(target);
  if ("error" in ctx) return fail(ctx.error, ctx.status);

  let text: string;
  const items: (Entry & { kind: "IMAGE" | "VIDEO" })[] = [];
  const uploaded: string[] = [];

  if (req.headers.get("content-type")?.includes("application/json")) {
    if (!blobEnabled) return fail("저장소 설정이 없어요.", 500);
    const body = (await req.json()) as { text?: string; files?: { pathname: string; duration?: number }[] };
    text = String(body.text ?? "").trim().slice(0, 1000);
    const files = Array.isArray(body.files) ? body.files : [];
    uploaded.push(...files.map((f) => String(f.pathname)).filter((p) => p.startsWith(ctx.prefix)));
    if (files.length > MAX_FILES) return cleanupFail(uploaded, `사진 · 영상은 ${MAX_FILES}개까지 올릴 수 있어요.`);
    for (const f of files) {
      const key = String(f.pathname);
      if (!key.startsWith(ctx.prefix) || key.includes("..")) return cleanupFail(uploaded, "잘못된 파일 경로예요.");
      const info = await blobInfo(key);
      if (!info) return cleanupFail(uploaded, "올린 파일을 찾지 못했어요. 다시 시도해 주세요.");
      const c = check(info.contentType, info.size, Number(f.duration ?? 0));
      if ("error" in c) return cleanupFail(uploaded, c.error);
      items.push({ key, mime: info.contentType, size: info.size, duration: c.duration, kind: c.kind });
    }
  } else {
    const form = await req.formData();
    text = String(form.get("text") ?? "").trim().slice(0, 1000);
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    const durations = form.getAll("durations").map((d) => Number(d));
    if (files.length > MAX_FILES) return fail(`사진 · 영상은 ${MAX_FILES}개까지 올릴 수 있어요.`);
    const prepared: { file: File; c: Exclude<Checked, { error: string }> }[] = [];
    for (let i = 0; i < files.length; i++) {
      const c = check(files[i].type, files[i].size, durations[i]);
      if ("error" in c) return fail(c.error);
      prepared.push({ file: files[i], c });
    }
    try {
      for (const p of prepared) {
        const key = `${ctx.prefix}${randomUUID()}.${p.c.ext}`;
        await saveFile(key, new Uint8Array(await p.file.arrayBuffer()));
        uploaded.push(key);
        items.push({ key, mime: p.file.type, size: p.file.size, duration: p.c.duration, kind: p.c.kind });
      }
    } catch (e) {
      console.error(e);
      return cleanupFail(uploaded, "업로드 중 문제가 생겼어요. 다시 시도해 주세요.", 500);
    }
  }

  if (!text && items.length === 0) return fail("글이나 사진 · 영상을 하나 이상 넣어 주세요.");

  try {
    await db.history.create({
      data: {
        groupId: ctx.groupId,
        planId: ctx.planId,
        userId: ctx.userId,
        text: text || null,
        media: { create: items.map((m, order) => ({ kind: m.kind, storageKey: m.key, mime: m.mime, size: m.size, durationSec: m.duration, order })) },
      },
    });
  } catch (e) {
    console.error(e);
    return cleanupFail(uploaded, "저장 중 문제가 생겼어요. 다시 시도해 주세요.", 500);
  }

  revalidatePath(`/g/${ctx.groupId}`, "layout");
  const g = `/g/${ctx.groupId}`;
  return NextResponse.json({ ok: true, url: ctx.planId ? `${g}/plans/${ctx.planId}` : `${g}/archive` });
}

async function cleanupFail(keys: string[], message: string, status = 400) {
  await Promise.allSettled(keys.map(deleteFile));
  return fail(message, status);
}
