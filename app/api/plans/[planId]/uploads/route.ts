import { uploadTokenRoute } from "@/lib/history-routes";

export async function POST(req: Request, { params }: { params: Promise<{ planId: string }> }) {
  return uploadTokenRoute(req, { planId: (await params).planId });
}
