import { createHistoryRoute } from "@/lib/history-routes";

/** 계획 없이 올리는 추억 */
export async function POST(req: Request, { params }: { params: Promise<{ groupId: string }> }) {
  return createHistoryRoute(req, { groupId: (await params).groupId });
}
