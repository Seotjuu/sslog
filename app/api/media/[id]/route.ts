import { Readable } from "node:stream";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { blobEnabled, fileSize, openFile, signedUrl } from "@/lib/storage";

/** 그룹 멤버에게만 사진 · 영상을 보여줌. 영상 탐색(사파리)을 위해 Range 요청 지원 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const media = await db.media.findUnique({ where: { id }, include: { history: { select: { plan: { select: { groupId: true } } } } } });
  if (!media) return new Response("Not found", { status: 404 });
  const member = await db.membership.findUnique({ where: { userId_groupId: { userId, groupId: media.history.plan.groupId } }, select: { id: true } });
  if (!member) return new Response("Not found", { status: 404 });

  // 배포: 멤버 확인 후 30분짜리 서명 주소로 넘김 (영상 탐색 · 큰 파일도 저장소가 직접 전송)
  if (blobEnabled) {
    return new Response(null, { status: 302, headers: { Location: await signedUrl(media.storageKey), "Cache-Control": "private, max-age=600" } });
  }

  const size = await fileSize(media.storageKey);
  const headers = new Headers({
    "Content-Type": media.mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=31536000, immutable",
  });

  const range = req.headers.get("range");
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (m) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    const stream = Readable.toWeb(openFile(media.storageKey, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  const stream = Readable.toWeb(openFile(media.storageKey)) as ReadableStream;
  return new Response(stream, { status: 200, headers });
}
