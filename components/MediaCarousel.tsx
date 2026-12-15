"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type Item = { id: string; kind: "IMAGE" | "VIDEO"; url: string };

/** 인스타그램처럼 옆으로 넘기는 사진 · 영상. 기본은 첫 사진 비율, square 면 모두 정사각형으로 채움 */
export function MediaCarousel({ items, square = false }: { items: Item[]; square?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [ratio, setRatio] = useState<number | null>(null);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-xl bg-surface-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ aspectRatio: square ? 1 : (ratio ?? 4 / 5) }}
        aria-label={`사진 · 영상 ${items.length}개`}
      >
        {items.map((m, i) =>
          m.kind === "VIDEO" ? (
            <video key={m.id} src={m.url} controls playsInline preload="metadata" className={`size-full shrink-0 snap-center bg-black ${square ? "object-cover" : "object-contain"}`} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={m.id}
              src={m.url}
              alt={`${i + 1}번째 사진`}
              loading={i === 0 ? "eager" : "lazy"}
              onLoad={!square && i === items.findIndex((x) => x.kind === "IMAGE") ? (e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight) : undefined}
              className={`size-full shrink-0 snap-center ${square ? "object-cover" : "object-contain"}`}
            />
          ),
        )}
      </div>
      {items.length > 1 && (
        <>
          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-xs font-bold text-white">{index + 1}/{items.length}</span>
          {index > 0 && (
            <button type="button" onClick={() => go(index - 1)} aria-label="이전" className="absolute left-2 top-1/2 hidden size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-[#26262C] shadow lg:flex">
              <Icon name="back" size={16} stroke={2.4} />
            </button>
          )}
          {index < items.length - 1 && (
            <button type="button" onClick={() => go(index + 1)} aria-label="다음" className="absolute right-2 top-1/2 hidden size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-[#26262C] shadow lg:flex">
              <Icon name="next" size={16} stroke={2.4} />
            </button>
          )}
          <div aria-hidden="true" className="mt-2 flex justify-center gap-1">
            {items.map((m, i) => (
              <span key={m.id} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-4 bg-accent" : "w-1.5 bg-line-strong"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
