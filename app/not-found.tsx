import Link from "next/link";
import { LogoMark } from "@/components/ui/Brand";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark size={56} />
      <h1 className="m-0 text-xl font-black">페이지를 찾을 수 없어요</h1>
      <p className="m-0 text-sm text-fg-2">삭제됐거나, 내가 속하지 않은 그룹의 페이지일 수 있어요.</p>
      <Link href="/" className="flex h-12 items-center rounded-2xl bg-accent px-6 text-[15px] font-bold text-on-accent no-underline">처음으로</Link>
    </main>
  );
}
