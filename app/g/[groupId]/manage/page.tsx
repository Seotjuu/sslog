import type { Metadata } from "next";
import { changeRole, removeMember, transferLeader } from "@/app/actions/groups";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Avatar } from "@/components/ui/Brand";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { db } from "@/lib/db";
import { isLeader, ROLE_LABEL } from "@/lib/roles";
import { requireMember } from "@/lib/session";
import { kst } from "@/lib/time";
import { InviteActions, LeaveForm, RenameForm } from "./ManageForms";

export const metadata: Metadata = { title: "그룹 관리" };

const ROLE_STYLE = { LEADER: "bg-accent text-on-accent", WRITER: "bg-accent-tint text-accent-text", MEMBER: "bg-surface-2 text-fg-2" } as const;

export default async function ManagePage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { groupId } = await params;
  const { tab = "members" } = await searchParams;
  const { user, group, role } = await requireMember(groupId);
  const leader = isLeader(role);
  const members = await db.membership.findMany({ where: { groupId }, include: { user: true }, orderBy: [{ role: "asc" }, { joinedAt: "asc" }] });
  const show = (t: string) => (tab === t ? "" : "hidden lg:flex");

  return (
    <Page wide>
      <TopBar title="그룹 관리" />
      <p className="-mt-2 m-0 text-sm text-fg-2">{leader ? "권한 변경과 내보내기는 그룹장만 할 수 있어요" : `${group.name} · 멤버 ${members.length}명`}</p>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section className={`min-w-0 grow flex-col gap-3 ${tab === "members" ? "flex" : "hidden lg:flex"}`}>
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
                      <form action={changeRole.bind(null, groupId, m.userId, m.role === "WRITER" ? "MEMBER" : "WRITER")}>
                        <SubmitButton className="h-9 rounded-[10px] border border-line-strong px-3 text-[13px] font-bold">{m.role === "WRITER" ? "멤버로" : "작성자로"}</SubmitButton>
                      </form>
                      <form action={transferLeader.bind(null, groupId, m.userId)}>
                        <ConfirmButton message={`${m.user.name}님에게 그룹장을 넘길까요? 나는 작성자가 돼요.`} className="h-9 rounded-[10px] border border-line-strong px-3 text-[13px] font-bold">그룹장 넘기기</ConfirmButton>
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
          <p className="m-0 text-xs leading-relaxed text-fg-2"><b className="text-fg">그룹장</b> 모든 관리 · <b className="text-fg">작성자</b> 계획 만들기 · 공지 · <b className="text-fg">멤버</b> 준비물 · 메모 · 히스토리</p>
        </section>

        <aside className="flex flex-col gap-4 lg:w-[340px] lg:shrink-0">
          <section className={`flex-col gap-3.5 rounded-[20px] bg-surface p-5 ${show("invite")} ${tab === "invite" ? "flex" : ""}`}>
            <h2 className="m-0 text-[15px] font-bold">초대코드</h2>
            <span className="text-[34px] font-black tracking-[0.18em]">{group.inviteCode}</span>
            <span className="text-[13px] text-fg-2">이 코드를 받은 친구는 바로 그룹에 들어와요. 들어오면 지난 기록이 모두 보여요.</span>
            <InviteActions code={group.inviteCode} groupName={group.name} />
          </section>
          <section className={`flex-col gap-4 rounded-[20px] bg-surface p-5 ${show("settings")} ${tab === "settings" ? "flex" : ""}`}>
            <h2 className="m-0 text-[15px] font-bold">그룹 설정</h2>
            {leader ? <RenameForm groupId={groupId} name={group.name} /> : <p className="m-0 text-sm text-fg-2">그룹 이름은 그룹장이 바꿀 수 있어요.</p>}
            <LeaveForm groupId={groupId} isLeader={leader} alone={members.length === 1} />
          </section>
        </aside>
      </div>
    </Page>
  );
}
