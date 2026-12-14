import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Page } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { requireMember } from "@/lib/session";
import { blobEnabled } from "@/lib/storage";
import { planPhase } from "@/lib/time";
import { HistoryForm } from "./HistoryForm";

export const metadata: Metadata = { title: "히스토리 남기기" };

export default async function NewHistoryPage({ params }: { params: Promise<{ groupId: string; planId: string }> }) {
  const { groupId, planId } = await params;
  const { user } = await requireMember(groupId);
  const plan = await db.plan.findFirst({ where: { id: planId, groupId }, select: { id: true, title: true, startsAt: true } });
  if (!plan) notFound();
  const back = `/g/${groupId}/plans/${planId}`;
  if (planPhase(plan.startsAt) === "prep") redirect(back);
  return (
    <Page>
      <HistoryForm planId={plan.id} planTitle={plan.title} backHref={back} uploadPrefix={blobEnabled ? `${groupId}/${plan.id}/${user.id}/` : null} />
    </Page>
  );
}
