import { updateHistoryRoute } from "@/lib/history-routes";

/** 히스토리 · 추억 수정 */
export async function PATCH(req: Request, { params }: { params: Promise<{ historyId: string }> }) {
  return updateHistoryRoute(req, (await params).historyId);
}
