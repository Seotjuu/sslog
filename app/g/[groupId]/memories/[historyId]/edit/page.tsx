import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { HistoryForm } from "@/components/history/HistoryForm";
import { Page } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { uploadPrefix } from "@/lib/history-upload";
import { mediaUrl } from "@/lib/media";
import { requireMember } from "@/lib/session";
import { blobEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "게시물 수정" };

/** 히스토리 · 추억 수정: 올린 사람만. 글 고치기 · 기존 사진 빼기 · 새 사진 더하기 · 순서 */
export default async function EditHistoryPage({ params }: { params: Promise<{ groupId: string; historyId: string }> }) {
  const { groupId, historyId } = await params;
  const { user } = await requireMember(groupId);
  const h = await db.history.findFirst({
    where: { id: historyId, groupId },
    include: { media: { orderBy: { order: "asc" } }, plan: { select: { id: true, title: true } } },
  });
  if (!h) notFound();
  const g = `/g/${groupId}`;
  const back = h.planId ? `${g}/plans/${h.planId}#h-${h.id}` : `${g}/archive#h-${h.id}`;
  if (h.userId !== user.id) redirect(back);

  return (
    <Page>
      <HistoryForm
        title="게시물 수정"
        subtitle={h.plan?.title ?? "계획 없는 추억"}
        backHref={back}
        endpoint={`/api/histories/${h.id}`}
        method="PATCH"
        submitLabel="저장"
        uploadUrl={h.planId ? `/api/plans/${h.planId}/uploads` : `/api/groups/${groupId}/uploads`}
        uploadPrefix={blobEnabled ? uploadPrefix(groupId, h.planId, user.id) : null}
        initial={{ text: h.text ?? "", media: h.media.map((m) => ({ id: m.id, kind: m.kind, url: mediaUrl(m.id), duration: m.durationSec })) }}
      />
    </Page>
  );
}
