import Link from "next/link";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Avatar } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { mediaUrl } from "@/lib/media";
import { relativeTime } from "@/lib/time";
import { HistoryMenu } from "./HistoryMenu";

export type HistoryCardData = {
  id: string;
  userId: string | null;
  text: string | null;
  pinnedAt: Date | null;
  createdAt: Date;
  user: { id: string; name: string | null; image: string | null } | null;
  media: { id: string; kind: "IMAGE" | "VIDEO" }[];
};

type Props = {
  h: HistoryCardData;
  /** 보는 사람 기준 권한 */
  viewer: { id: string; leader: boolean };
  groupId: string;
  /** 계획 이름을 제목으로 보여줄 때 */
  plan?: { href: string; title: string } | null;
  /** 사진을 정사각형으로 맞춰 피드 카드 크기를 통일 */
  square?: boolean;
};

/** 히스토리 · 추억 게시물 한 개 */
export function HistoryCard({ h, viewer, groupId, plan, square = false }: Props) {
  const mine = h.userId === viewer.id;
  return (
    <article id={`h-${h.id}`} className="flex scroll-mt-4 flex-col gap-3 rounded-[20px] bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <Avatar name={h.user?.name ?? "탈퇴"} image={h.user?.image} id={h.user?.id} size={36} />
        <span className="flex min-w-0 grow flex-col">
          <span className="text-sm font-bold">{h.user?.name ?? "탈퇴한 멤버"}</span>
          <span className="flex items-center gap-1 truncate text-xs text-fg-2">
            {h.pinnedAt && <span className="flex items-center gap-0.5 font-bold text-accent-text"><Icon name="tack" size={12} stroke={2.4} />고정 ·</span>}
            {relativeTime(h.createdAt)}
          </span>
        </span>
        <HistoryMenu
          historyId={h.id}
          pinned={Boolean(h.pinnedAt)}
          editHref={mine ? `/g/${groupId}/memories/${h.id}/edit` : null}
          canDelete={mine || viewer.leader}
        />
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
