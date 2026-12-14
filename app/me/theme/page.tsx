import type { Metadata } from "next";
import { setTheme } from "@/app/actions/me";
import { Page, TopBar } from "@/components/nav/AppShell";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/session";
import { THEMES } from "@/lib/themes";

export const metadata: Metadata = { title: "테마" };

export default async function ThemePage() {
  const user = await requireUser();
  const follow = user.theme === "auto";
  return (
    <Page>
      <TopBar title="테마" back="/me" />
      <form action={setTheme.bind(null, follow ? "white" : "auto")}>
        <button type="submit" role="switch" aria-checked={follow} className="flex w-full cursor-pointer items-center gap-3 rounded-[18px] bg-surface p-4 text-left">
          <span className="flex grow flex-col gap-0.5">
            <span className="text-[15px] font-bold">시스템 설정 따라가기</span>
            <span className="text-xs text-fg-2">평소엔 화이트, 기기가 다크 모드면 다크 테마</span>
          </span>
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${follow ? "bg-accent" : "bg-surface-3"}`}>
            <span className={`absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white shadow transition-transform ${follow ? "translate-x-5" : ""}`} />
          </span>
        </button>
      </form>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {THEMES.map((t) => {
          const on = user.theme === t.id;
          return (
            <form key={t.id} action={setTheme.bind(null, t.id)}>
              <button type="submit" aria-pressed={on} className={`flex w-full cursor-pointer flex-col gap-2 rounded-2xl border-2 bg-surface p-2 text-left ${on ? "border-accent-text" : "border-transparent"}`}>
                <span className="relative flex h-16 items-end gap-1.5 rounded-[10px] border border-black/10 p-2" style={{ background: t.bg }}>
                  <span className="h-3 w-8 rounded-full" style={{ background: t.accent }} />
                  <span className="h-3 w-5 rounded-full opacity-40" style={{ background: t.accent }} />
                  {on && <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-on-accent"><Icon name="check" size={12} stroke={3.2} /></span>}
                </span>
                <span className="px-1 pb-0.5 text-[13px] font-bold">{t.label}</span>
              </button>
            </form>
          );
        })}
      </div>
    </Page>
  );
}
