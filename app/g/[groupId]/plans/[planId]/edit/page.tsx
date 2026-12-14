import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { updatePlan } from "@/app/actions/plans";
import { Page } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { canEditPlan } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { toDateInput, toTimeInput } from "@/lib/time";
import { PlanForm } from "../../PlanForm";

export const metadata: Metadata = { title: "계획 고치기" };

export default async function EditPlanPage({ params }: { params: Promise<{ groupId: string; planId: string }> }) {
  const { groupId, planId } = await params;
  const { user, role } = await requireMember(groupId);
  const plan = await db.plan.findFirst({ where: { id: planId, groupId }, include: { participants: true, items: { orderBy: { order: "asc" } } } });
  if (!plan) notFound();
  if (!canEditPlan(role, user.id, plan)) redirect(`/g/${groupId}/plans/${planId}`);
  const memberships = await db.membership.findMany({ where: { groupId }, include: { user: true }, orderBy: { joinedAt: "asc" } });
  const members = memberships.map((m) => ({ id: m.userId, name: m.user.name, image: m.user.image, isMe: m.userId === user.id }));
  members.sort((a, b) => Number(b.isMe) - Number(a.isMe));
  const nm = plan.notifyMinutes ?? 600;

  return (
    <Page>
      <PlanForm
        action={updatePlan.bind(null, planId)}
        members={members}
        cancelHref={`/g/${groupId}/plans/${planId}`}
        submitLabel="저장"
        defaults={{
          title: plan.title,
          date: toDateInput(plan.startsAt),
          time: toTimeInput(plan.startsAt),
          place: plan.place ?? "",
          notice: plan.notice ?? "",
          notifyOn: plan.notifyMinutes !== null,
          notifyTime: `${String(Math.floor(nm / 60)).padStart(2, "0")}:${String(nm % 60).padStart(2, "0")}`,
          participants: plan.participants.map((p) => p.userId),
          items: plan.items.map((i) => i.text),
        }}
      />
    </Page>
  );
}
