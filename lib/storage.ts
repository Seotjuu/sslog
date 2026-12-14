import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import "server-only";
import path from "node:path";

// 로컬 저장소 (테스트 배포 전까지). 나중에 Supabase Storage / R2로 바꿀 때 이 파일만 교체.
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

export async function deleteFile(key: string) {
  await rm(resolveKey(key), { force: true });
}

export async function deletePrefix(prefix: string) {
  await rm(resolveKey(prefix), { recursive: true, force: true });
}
