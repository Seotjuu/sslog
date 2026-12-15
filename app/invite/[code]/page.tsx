import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { kakaoEnabled, signIn } from "@/auth";
import { LogoMark } from "@/components/ui/Brand";
import { KakaoIcon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { db } from "@/lib/db";
import { normalizeCode } from "@/lib/invite";
import { joinByCode } from "@/lib/join";
import { getCurrentUser } from "@/lib/session";
import { shareMeta } from "@/lib/site";

type Props = { params: Promise<{ code: string }> };

const findGroup = async (raw: string) => {
  const code = normalizeCode(raw);
  if (code.length !== 6) return null;
  return db.group.findUnique({
    where: { inviteCode: code },
    select: { id: true, name: true, private: true, inviteCode: true, _count: { select: { memberships: true } } },
  });
};

// 카톡으로 공유하면 "'그룹명' 그룹 초대"로 보임 (로그인 없이도 미리보기가 나오도록 이 페이지는 로그인을 강제하지 않음)
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = await findGroup((await params).code);
  if (!group) return { title: "초대" };
  const title = `'${group.name}' 그룹 초대`;
  const description = group.private
    ? "SSLOG에서 함께 약속을 잡고 추억을 남겨요. 비공개 그룹이라 그룹장이 승인하면 들어갈 수 있어요."
    : "SSLOG에서 함께 약속을 잡고 추억을 남겨요. 링크를 누르고 카카오로 시작하면 바로 들어가요.";
  return { title: { absolute: title }, description, ...shareMeta(title, description) };
}

/** 초대 링크: 로그인하면 코드 입력 없이 바로 가입 (비공개 그룹은 가입 요청 → 그룹장 승인) */
export default async function InvitePage({ params }: Props) {
  const { code } = await params;
  const group = await findGroup(code);

  if (!group) {
    return (
      <Shell>
        <h1 className="m-0 text-2xl font-black">초대 링크가 맞지 않아요</h1>
        <p className="m-0 text-sm leading-relaxed text-fg-2">그룹이 없어졌거나 링크가 잘렸을 수 있어요.<br />초대한 친구에게 다시 받아 주세요.</p>
        <Link href="/" className="mt-4 flex h-[54px] w-full items-center justify-center rounded-[14px] bg-accent text-base font-bold text-on-accent no-underline">SSLOG로 가기</Link>
      </Shell>
    );
  }

  const user = await getCurrentUser();
  if (user) {
    const r = await joinByCode(user.id, group.inviteCode);
    if (r.status === "member" || r.status === "joined") redirect(`/g/${group.id}`);
    return (
      <Shell>
        <h1 className="m-0 text-2xl font-black leading-snug">가입을 요청했어요</h1>
        <p className="m-0 text-sm leading-relaxed text-fg-2"><b className="text-fg">{group.name}</b> 그룹은 비공개라<br />그룹장이 승인하면 들어갈 수 있어요.</p>
        <Link href="/groups" className="mt-4 flex h-[54px] w-full items-center justify-center rounded-[14px] bg-accent text-base font-bold text-on-accent no-underline">내 그룹 보기</Link>
      </Shell>
    );
  }

  async function kakao() {
    "use server";
    await signIn("kakao", { redirectTo: `/invite/${group!.inviteCode}` });
  }

  return (
    <Shell>
      <span className="text-sm font-bold text-accent-text">그룹 초대</span>
      <h1 className="m-0 text-[26px] font-black leading-snug">&apos;{group.name}&apos; 그룹에<br />초대받았어요</h1>
      <p className="m-0 text-sm leading-relaxed text-fg-2">
        멤버 {group._count.memberships}명 ·{" "}
        {group.private ? "비공개 그룹이라 그룹장이 승인하면 들어가요" : "카카오로 시작하면 바로 들어가요"}
      </p>
      <div className="mt-6 flex w-full flex-col gap-3.5">
        {kakaoEnabled ? (
          <form action={kakao}>
            <SubmitButton className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#FEE500] text-base font-bold text-[#191919]">
              <KakaoIcon /> 카카오로 시작하기
            </SubmitButton>
          </form>
        ) : (
          <p className="m-0 rounded-xl bg-surface px-4 py-3 text-center text-[13px] text-fg-2">카카오 로그인 키가 아직 없어요.</p>
        )}
        <p className="m-0 text-center text-xs text-fg-2">
          시작하면 <a href="/terms" className="text-fg-2 underline">이용약관</a>과 <a href="/privacy" className="text-fg-2 underline">개인정보처리방침</a>에 동의하게 돼요
        </p>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <LogoMark size={72} />
      <div className="mt-2 flex w-full flex-col items-center gap-3">{children}</div>
    </main>
  );
}
