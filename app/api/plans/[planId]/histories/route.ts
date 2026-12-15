import { createHistoryRoute } from "@/lib/history-routes";

export async function POST(req: Request, { params }: { params: Promise<{ planId: string }> }) {
  return createHistoryRoute(req, { planId: (await params).planId });
}
