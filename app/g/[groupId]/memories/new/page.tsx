import type { Metadata } from "next";
import { Page } from "@/components/nav/AppShell";
import { HistoryForm } from "@/components/history/HistoryForm";
import { uploadPrefix } from "@/lib/history-upload";
import { requireMember } from "@/lib/session";
import { blobEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "추억 올리기" };

/** 계획 없이 바로 올리는 추억: 추억 탭 피드에 쌓임 */
export default async function NewMemoryPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const { user, group } = await requireMember(groupId);
  return (
    <Page>
      <HistoryForm
        title="추억 올리기"
        subtitle={`${group.name} 추억 피드에 올라가요`}
        backHref={`/g/${groupId}`}
        endpoint={`/api/groups/${groupId}/memories`}
        uploadUrl={`/api/groups/${groupId}/uploads`}
        uploadPrefix={blobEnabled ? uploadPrefix(groupId, null, user.id) : null}
        placeholder="어떤 순간이었나요?"
      />
    </Page>
  );
}
