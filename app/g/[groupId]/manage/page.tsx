import type { Metadata } from "next";
import { approveJoin, rejectJoin, removeMember, transferLeader } from "@/app/actions/groups";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Avatar } from "@/components/ui/Brand";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { db } from "@/lib/db";
import { isLeader, ROLE_LABEL } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { kst, relativeTime } from "@/lib/time";
import { InviteActions, LeaveForm, PrivateSwitch, RenameForm } from "./ManageForms";

export const metadata: Metadata = { title: "그룹 관리" };

const ROLE_STYLE = { LEADER: "bg-accent text-on-accent", WRITER: "bg-surface-2 text-fg-2", MEMBER: "bg-surface-2 text-fg-2" } as const;

export default async function ManagePage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const [{ user, group, role }, members, requests] = await Promise.all([
    requireMember(groupId),
    db.membership.findMany({ where: { groupId }, include: { user: true }, orderBy: [{ role: "asc" }, { joinedAt: "asc" }] }),
    db.joinRequest.findMany({ where: { groupId }, include: { user: { select: { id: true, name: true, image: true } } }, orderBy: { createdAt: "asc" } }),
  ]);
  const leader = isLeader(role);

  return (
    <Page wide>
      <TopBar title="그룹 관리" />
      <p className="-mt-2 m-0 text-sm text-fg-2">{leader ? "그룹장 넘기기와 내보내기는 그룹장만 할 수 있어요" : `${group.name} · 멤버 ${members.length}명`}</p>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 grow flex-col gap-6">
        {leader && requests.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="m-0 text-[17px] font-bold">가입 요청 <span className="text-accent-text">{requests.length}</span></h2>
            <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[18px] bg-surface p-0">
              {requests.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                  <Avatar name={r.user.name} image={r.user.image} id={r.user.id} size={38} />
                  <span className="flex min-w-0 grow flex-col">
                    <span className="truncate text-[15px] font-bold">{r.user.name}</span>
                    <span className="text-xs text-fg-2">{relativeTime(r.createdAt)} 요청</span>
                  </span>
                  <div className="flex gap-1.5">
                    <form action={rejectJoin.bind(null, groupId, r.id)}>
                      <ConfirmButton message={`${r.user.name}님의 가입 요청을 거절할까요?`} className="h-9 rounded-[10px] px-3 text-[13px] font-medium text-danger">거절</ConfirmButton>
                    </form>
                    <form action={approveJoin.bind(null, groupId, r.id)}>
                      <SubmitButton className="h-9 rounded-[10px] bg-accent px-3.5 text-[13px] font-bold text-on-accent">승인</SubmitButton>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-[17px] font-bold">멤버 {members.length}</h2>
          <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[18px] bg-surface p-0">
            {members.map((m) => {
              const me = m.userId === user.id;
              const k = kst(m.joinedAt);
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                  <Avatar name={m.user.name} image={m.user.image} id={m.userId} size={38} />
                  <span className="flex min-w-0 grow flex-col">
                    <span className="truncate text-[15px] font-bold">{m.user.name}{me ? " (나)" : ""}</span>
                    <span className="text-xs text-fg-2">{k.y}.{String(k.m).padStart(2, "0")}.{String(k.d).padStart(2, "0")} 가입</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ROLE_STYLE[m.role]}`}>{ROLE_LABEL[m.role]}</span>
                  {leader && !me && (
                    <div className="flex w-full flex-wrap justify-end gap-1.5 lg:w-auto">
                      <form action={transferLeader.bind(null, groupId, m.userId)}>
                        <ConfirmButton message={`${m.user.name}님에게 그룹장을 넘길까요? 나는 멤버가 돼요.`} className="h-9 rounded-[10px] border border-line-strong px-3 text-[13px] font-bold">그룹장 넘기기</ConfirmButton>
                      </form>
                      <form action={removeMember.bind(null, groupId, m.userId)}>
                        <ConfirmButton message={`${m.user.name}님을 그룹에서 내보낼까요?`} className="h-9 rounded-[10px] px-3 text-[13px] font-medium text-danger">내보내기</ConfirmButton>
                      </form>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        </div>

        <aside className="flex flex-col gap-4 lg:w-[340px] lg:shrink-0">
          <section className="flex flex-col gap-3.5 rounded-[20px] bg-surface p-5">
            <h2 className="m-0 text-[15px] font-bold">초대코드</h2>
            <span className="text-[34px] font-black tracking-[0.18em]">{group.inviteCode}</span>
            <span className="text-[13px] leading-relaxed text-fg-2">{group.private ? "비공개 그룹이라 초대 링크를 누르거나 코드를 입력하면 가입 요청이 와요. 그룹장이 승인하면 들어와요." : "초대하기로 보낸 링크를 누르면 코드 입력 없이 바로 들어와요. 들어오면 지난 기록이 모두 보여요."}</span>
            <InviteActions code={group.inviteCode} groupName={group.name} isPrivate={group.private} />
          </section>
          <section className="flex flex-col gap-4 rounded-[20px] bg-surface p-5">
            <h2 className="m-0 text-[15px] font-bold">그룹 설정</h2>
            {leader ? <RenameForm groupId={groupId} name={group.name} /> : <p className="m-0 text-sm text-fg-2">그룹 이름은 그룹장이 바꿀 수 있어요.</p>}
            {leader && <PrivateSwitch groupId={groupId} value={group.private} />}
            <LeaveForm groupId={groupId} alone={members.length === 1} />
          </section>
        </aside>
      </div>
    </Page>
  );
}
