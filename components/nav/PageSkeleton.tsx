import { Page } from "./AppShell";

/** 탭을 누르자마자 보이는 자리 표시 화면 (서버 응답이 오는 동안) */
export function PageSkeleton() {
  return (
    <Page wide>
      <div aria-busy="true" aria-label="불러오는 중" className="flex animate-pulse flex-col gap-4 lg:gap-6">
        <div className="flex h-12 items-center">
          <span className="h-6 w-32 rounded-lg bg-surface-2" />
        </div>
        <span className="h-24 rounded-[18px] bg-surface" />
        <span className="h-16 rounded-[14px] bg-surface" />
        <span className="h-16 rounded-[14px] bg-surface" />
        <span className="h-40 rounded-[18px] bg-surface" />
      </div>
    </Page>
  );
}
