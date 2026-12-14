"use client";

import { usePathname, useSearchParams } from "next/navigation";

/** 탭 · 보기 방식이 바뀔 때마다 새로 그려지며 살짝 떠오르는 전환 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const key = usePathname() + "?" + useSearchParams().toString();
  return (
    <div key={key} className="sl-page">
      {children}
    </div>
  );
}
