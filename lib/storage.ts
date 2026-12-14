import "server-only";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, head, issueSignedToken, list, presignUrl } from "@vercel/blob";

/**
 * 사진 · 영상 저장소.
 * - 배포(Vercel): Vercel Blob 비공개 저장소. BLOB_READ_WRITE_TOKEN 이 있으면 자동으로 사용.
 *   브라우저가 Blob으로 직접 올리고(서버 요청 4.5MB 제한 회피), 볼 때는 짧게 유효한 서명 주소로 보냄.
 * - 로컬 개발: ./uploads 폴더.
 */
export const blobEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

// ───────── 로컬 ─────────
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./uploads");

function resolveKey(key: string) {
  const full = path.resolve(/*turbopackIgnore: true*/ ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("잘못된 파일 경로");
  return full;
}

export async function saveFile(key: string, data: Uint8Array) {
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
}

export async function fileSize(key: string) {
  return (await stat(resolveKey(key))).size;
}

export function openFile(key: string, range?: { start: number; end: number }) {
  return createReadStream(resolveKey(key), range);
}

// ───────── 공통 ─────────
export async function deleteFile(key: string) {
  if (blobEnabled) return del(key);
  await rm(resolveKey(key), { force: true });
}

export async function deletePrefix(prefix: string) {
  if (blobEnabled) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `${prefix}/`, cursor, limit: 1000 });
      if (page.blobs.length) await del(page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return;
  }
  await rm(resolveKey(prefix), { recursive: true, force: true });
}

/** Blob에 올라간 파일 정보 (없으면 null) */
export async function blobInfo(pathname: string) {
  try {
    const meta = await head(pathname);
    return { size: meta.size, contentType: meta.contentType };
  } catch {
    return null;
  }
}

/** 비공개 Blob 파일을 잠깐(30분) 볼 수 있는 주소 — 멤버 확인을 마친 뒤에만 발급 */
export async function signedUrl(pathname: string) {
  const validUntil = Date.now() + 30 * 60 * 1000;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, { operation: "get", pathname, access: "private", validUntil });
  return presignedUrl;
}
