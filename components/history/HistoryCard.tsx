import Link from "next/link";
import { deleteHistory } from "@/app/actions/me";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Avatar } from "@/components/ui/Brand";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Icon } from "@/components/ui/Icon";
import { mediaUrl } from "@/lib/media";
import { relativeTime } from "@/lib/time";

export type HistoryCardData = {
  id: string;
  userId: string | null;
  text: string | null;
  createdAt: Date;
  user: { id: string; name: string | null; image: string | null } | null;
  media: { id: string; kind: "IMAGE" | "VIDEO" }[];
};

/**
 * 히스토리 · 추억 게시물 한 개.
 * plan 을 주면 계획 이름을 제목으로 보여줌. square 면 사진을 정사각형으로 맞춰 피드 카드 크기를 통일
 */
export function HistoryCard({ h, canDelete, plan, square = false }: { h: HistoryCardData; canDelete: boolean; plan?: { href: string; title: string } | null; square?: boolean }) {
  return (
    <article id={`h-${h.id}`} className="flex scroll-mt-4 flex-col gap-3 rounded-[20px] bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <Avatar name={h.user?.name ?? "탈퇴"} image={h.user?.image} id={h.user?.id} size={36} />
        <span className="flex min-w-0 grow flex-col">
          <span className="text-sm font-bold">{h.user?.name ?? "탈퇴한 멤버"}</span>
          <span className="truncate text-xs text-fg-2">{relativeTime(h.createdAt)}</span>
        </span>
        {canDelete && (
          <form action={deleteHistory.bind(null, h.id)}>
            <ConfirmButton message="이 게시물을 삭제할까요? 사진 · 영상도 함께 지워져요." aria-label="게시물 삭제" className="flex size-9 items-center justify-center text-fg-3"><Icon name="trash" size={18} /></ConfirmButton>
          </form>
        )}
      </div>
      {plan && (
        <Link href={plan.href} className="-mt-1 flex items-center gap-1 self-start text-[15px] font-bold text-fg no-underline">
          {plan.title}<Icon name="next" size={14} className="text-fg-3" />
        </Link>
      )}
      {h.media.length > 0 && <MediaCarousel square={square} items={h.media.map((m) => ({ id: m.id, kind: m.kind, url: mediaUrl(m.id) }))} />}
      {h.text && <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed">{h.text}</p>}
    </article>
  );
}
