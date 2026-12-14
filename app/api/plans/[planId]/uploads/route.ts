import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { historyUploadContext } from "@/lib/history-upload";
import { IMAGE_TYPES, MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/lib/media";

/** 브라우저 → Vercel Blob 직접 업로드용 짧은 토큰 발급. 멤버 · 경로 · 파일 종류 · 용량을 여기서 제한 */
export async function POST(req: Request, { params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const ctx = await historyUploadContext(planId);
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
