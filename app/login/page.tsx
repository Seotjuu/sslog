import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { devLoginEnabled, kakaoEnabled, signIn } from "@/auth";
import { LogoMark, Wordmark } from "@/components/ui/Brand";
import { KakaoIcon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "로그인" };

const CARDS = [
  { r: "-9deg", cls: "left-[-14px] top-[54px] w-32 h-[150px]", bg: "bg-p1", cap: "8월 · 강릉 여행", delay: "0s" },
  { r: "7deg", cls: "right-[22px] top-9 w-[120px] h-[140px]", bg: "bg-p2", cap: "10월 · 할로윈", delay: "-2s" },
  { r: "4deg", cls: "left-[132px] top-32 w-[104px] h-[120px]", bg: "bg-p3", cap: "9월 · 캠핑", delay: "-4s" },
  { r: "-6deg", cls: "right-[-18px] bottom-[220px] w-[124px] h-[146px]", bg: "bg-p5", cap: "12월 · 송년회", delay: "-3s" },
  { r: "8deg", cls: "left-[18px] bottom-[190px] w-28 h-[132px]", bg: "bg-p4", cap: "3월 · 벚꽃", delay: "-1s" },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/");
  const { next } = await searchParams;
  const redirectTo = next?.startsWith("/") && !next.startsWith("//") ? next : "/";

  async function kakao() {
    "use server";
    await signIn("kakao", { redirectTo });
  }
  async function dev(formData: FormData) {
    "use server";
    await signIn("dev", { name: formData.get("name"), redirectTo });
  }

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col overflow-hidden px-6 pb-10">
      <div aria-hidden="true">
        {CARDS.map((c) => (
          <div
            key={c.cap}
            className={`sl-float absolute flex flex-col gap-1.5 rounded-[10px] bg-surface p-2 pb-2.5 shadow-sl ${c.cls}`}
            style={{ "--r": c.r, animationDelay: c.delay } as React.CSSProperties}
          >
            <div className={`grow rounded ${c.bg}`} />
            <div className="text-[11px] font-bold text-fg-2">{c.cap}</div>
          </div>
        ))}
      </div>

      <div className="relative mt-[34vh] flex flex-col items-center gap-3.5 text-center">
        <LogoMark size={88} />
        <h1 className="m-0"><Wordmark className="text-[52px]" /></h1>
        <p className="m-0 font-bold">우리끼리 쓰는 일정 · 추억 기록장</p>
        <p className="m-0 text-[13px] text-fg-2">약속부터 추억까지, 우리 그룹만의 공간</p>
      </div>

      <div className="relative mt-auto flex flex-col gap-3.5 pt-10">
        {kakaoEnabled ? (
          <form action={kakao}>
            <SubmitButton className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#FEE500] text-base font-bold text-[#191919]">
              <KakaoIcon /> 카카오로 시작하기
            </SubmitButton>
          </form>
        ) : (
          <p className="m-0 rounded-xl bg-surface px-4 py-3 text-center text-[13px] text-fg-2">
            카카오 로그인 키가 아직 없어요. <code>.env</code>의 AUTH_KAKAO_ID를 채우면 버튼이 나타나요.
          </p>
        )}

        {devLoginEnabled && (
          <form action={dev} className="flex flex-col gap-2 rounded-2xl border border-dashed border-line-strong p-3">
            <label htmlFor="dev-name" className="text-xs font-bold text-fg-2">개발용 로그인 (로컬에서만 보여요)</label>
            <div className="flex gap-2">
              <input id="dev-name" name="name" required maxLength={20} placeholder="이름 (예: 뭉치)" className="h-11 min-w-0 grow rounded-xl border border-line px-3" />
              <SubmitButton className="h-11 shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-on-accent">들어가기</SubmitButton>
            </div>
          </form>
        )}

        <p className="m-0 text-center text-xs text-fg-2">
          시작하면 <a href="#" className="text-fg-2 underline">이용약관</a>과 <a href="#" className="text-fg-2 underline">개인정보처리방침</a>에 동의하게 돼요
        </p>
      </div>
    </main>
  );
}
