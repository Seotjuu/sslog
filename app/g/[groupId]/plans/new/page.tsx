import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createPlan } from "@/app/actions/plans";
import { Page } from "@/components/nav/AppShell";
import { db } from "@/lib/db";
import { canManagePlans } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { kstDateKey } from "@/lib/time";
import { PlanForm } from "../PlanForm";

export const metadata: Metadata = { title: "새 계획" };

export default async function NewPlanPage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ date?: string }> }) {
  const { groupId } = await params;
  const { date } = await searchParams;
  const { user, role } = await requireMember(groupId);
  if (!canManagePlans(role)) redirect(`/g/${groupId}`);
  const memberships = await db.membership.findMany({ where: { groupId }, include: { user: true }, orderBy: { joinedAt: "asc" } });
  const members = memberships.map((m) => ({ id: m.userId, name: m.user.name, image: m.user.image, isMe: m.userId === user.id }));
  members.sort((a, b) => Number(b.isMe) - Number(a.isMe));

  return (
    <Page>
      <PlanForm
        action={createPlan.bind(null, groupId)}
        members={members}
        cancelHref={`/g/${groupId}`}
        submitLabel="만들기"
        defaults={{
          title: "",
          date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : kstDateKey(new Date(Date.now() + 7 * 86400_000)),
          time: "19:00",
          place: "",
          notice: "",
          notifyOn: true,
          notifyTime: "10:00",
          participants: members.map((m) => m.id),
          items: [],
        }}
      />
    </Page>
  );
}
