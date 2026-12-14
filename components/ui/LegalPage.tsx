import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-5 py-6">
      <div className="-mx-2 flex h-12 items-center gap-1">
        <Link href="/me/settings" aria-label="뒤로" className="flex size-11 items-center justify-center text-fg"><Icon name="back" size={22} stroke={2.2} /></Link>
        <h1 className="m-0 text-lg font-bold">{title}</h1>
      </div>
      <div className="flex flex-col gap-3 rounded-[18px] bg-surface p-5 text-sm leading-relaxed text-fg-2 [&_h2]:m-0 [&_h2]:mt-2 [&_h2]:text-[15px] [&_h2]:text-fg [&_p]:m-0">
        {children}
      </div>
    </main>
  );
}
