import { uploadTokenRoute } from "@/lib/history-routes";

export async function POST(req: Request, { params }: { params: Promise<{ groupId: string }> }) {
  return uploadTokenRoute(req, { groupId: (await params).groupId });
}
