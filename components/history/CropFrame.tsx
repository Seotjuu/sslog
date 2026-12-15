"use client";

import { useEffect, useRef, useState } from "react";
import { clampCrop, type Crop, MAX_SCALE, minScale } from "./crop";

/** 사진을 프레임 안에 그리기 — 컨테이너 너비 단위(cqw)라 썸네일 · 편집기 크기 상관없이 같은 모양 */
export function CropView({ url, ar, ratio, crop, className = "" }: { url: string; ar: number; ratio: number; crop: Crop; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-white [container-type:inline-size] ${className}`} style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none select-none"
        style={{
          width: `${crop.s * 100}cqw`,
          left: `calc(50% + ${crop.ox * 100}cqw - ${crop.s * 50}cqw)`,
          top: `calc(50% + ${crop.oy * 100}cqw - ${crop.s * ar * 50}cqw)`,
        }}
      />
    </div>
  );
}

/** 편집기: 드래그로 위치, 두 손가락 · 휠 · 슬라이더로 크기 */
export function CropEditor({ url, ar, ratio, crop, onChange }: { url: string; ar: number; ratio: number; crop: Crop; onChange: (c: Crop) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const latest = useRef({ crop, ar, ratio, onChange });
  latest.current = { crop, ar, ratio, onChange };
  const [dragging, setDragging] = useState(false);

  const apply = (next: Crop) => latest.current.onChange(clampCrop(next, latest.current.ar, latest.current.ratio));

  // 휠 줌은 페이지 스크롤을 막아야 해서 passive: false 로 직접 등록
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const c = latest.current.crop;
      apply({ ...c, s: c.s * Math.exp(-e.deltaY * 0.0015) });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function onPointerDown(e: React.PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
  }
  function onPointerMove(e: React.PointerEvent) {
    const map = pointers.current;
    const prev = map.get(e.pointerId);
    if (!prev || !box.current) return;
    const W = box.current.clientWidth;
    const c = latest.current.crop;
    if (map.size === 1) {
      map.set(e.pointerId, { x: e.clientX, y: e.clientY });
      apply({ ...c, ox: c.ox + (e.clientX - prev.x) / W, oy: c.oy + (e.clientY - prev.y) / W });
      return;
    }
    // 두 손가락: 거리 비율만큼 확대 · 축소, 가운데 점 이동만큼 위치 이동
    const other = [...map.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (!other) return;
    const before = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
    const after = Math.hypot(e.clientX - other.x, e.clientY - other.y) || 1;
    map.set(e.pointerId, { x: e.clientX, y: e.clientY });
    apply({ s: c.s * (after / before), ox: c.ox + (e.clientX - prev.x) / 2 / W, oy: c.oy + (e.clientY - prev.y) / 2 / W });
  }
  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setDragging(false);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const step = 0.02;
    const c = crop;
    const moves: Record<string, Crop> = {
      ArrowLeft: { ...c, ox: c.ox - step },
      ArrowRight: { ...c, ox: c.ox + step },
      ArrowUp: { ...c, oy: c.oy - step },
      ArrowDown: { ...c, oy: c.oy + step },
      "+": { ...c, s: c.s * 1.1 },
      "=": { ...c, s: c.s * 1.1 },
      "-": { ...c, s: c.s / 1.1 },
    };
    if (moves[e.key]) { e.preventDefault(); apply(moves[e.key]); }
  }

  const sMin = minScale(ar, ratio);
  return (
    <div className="flex flex-col gap-3">
      <div
        ref={box}
        role="application"
        tabIndex={0}
        aria-label="사진 위치 조정. 방향키로 옮기고 + - 키로 크기를 바꿔요"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        onDoubleClick={() => apply({ s: 1, ox: 0, oy: 0 })}
        className={`relative touch-none overflow-hidden rounded-2xl outline-offset-2 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <CropView url={url} ar={ar} ratio={ratio} crop={crop} />
        {/* 삼등분 안내선: 움직이는 동안만 */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${dragging ? "opacity-100" : "opacity-0"}`}>
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/70 shadow-[0_0_2px_rgba(0,0,0,.4)]" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/70 shadow-[0_0_2px_rgba(0,0,0,.4)]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/70 shadow-[0_0_2px_rgba(0,0,0,.4)]" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/70 shadow-[0_0_2px_rgba(0,0,0,.4)]" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="text-xs text-fg-3">작게</span>
        <input
          type="range"
          aria-label="사진 크기"
          min={Math.log(sMin)}
          max={Math.log(MAX_SCALE)}
          step={0.01}
          value={Math.min(Math.log(MAX_SCALE), Math.max(Math.log(sMin), Math.log(crop.s)))}
          disabled={sMin >= MAX_SCALE}
          onChange={(e) => apply({ ...crop, s: Math.exp(Number(e.target.value)) })}
          className="h-11 grow cursor-pointer accent-[var(--accent)]"
        />
        <span aria-hidden="true" className="text-xs text-fg-3">크게</span>
        <button type="button" onClick={() => apply({ s: 1, ox: 0, oy: 0 })} className="h-9 shrink-0 cursor-pointer rounded-lg bg-surface-2 px-3 text-xs font-bold">원래대로</button>
      </div>
    </div>
  );
}
