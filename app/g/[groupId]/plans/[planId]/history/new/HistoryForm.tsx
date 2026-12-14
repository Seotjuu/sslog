"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { IMAGE_TYPES, MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_TYPES } from "@/lib/media";

type Picked = { id: string; file: File; url: string; kind: "IMAGE" | "VIDEO"; duration: number | null };

function readDuration(url: string) {
  return new Promise<number>((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => resolve(v.duration);
    v.onerror = () => reject(new Error("영상을 읽지 못했어요"));
    v.src = url;
  });
}

export function HistoryForm({ planId, planTitle, backHref }: { planId: string; planTitle: string; backHref: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Picked[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function onPick(files: FileList | null) {
    if (!files) return;
    setError(null);
    const next: Picked[] = [];
    for (const file of Array.from(files)) {
      if (items.length + next.length >= MAX_FILES) { setError(`사진 · 영상은 ${MAX_FILES}개까지 올릴 수 있어요.`); break; }
      const url = URL.createObjectURL(file);
      if (VIDEO_TYPES[file.type]) {
        try {
          const duration = await readDuration(url);
          if (duration > MAX_VIDEO_SECONDS + 0.5) { setError(`'${file.name}'은(는) 1분이 넘어요. 영상은 1분 이하만 올릴 수 있어요.`); URL.revokeObjectURL(url); continue; }
          if (file.size > MAX_VIDEO_BYTES) { setError(`'${file.name}'은(는) 용량이 너무 커요.`); URL.revokeObjectURL(url); continue; }
          next.push({ id: crypto.randomUUID(), file, url, kind: "VIDEO", duration });
        } catch {
          setError(`'${file.name}' 영상을 읽지 못했어요.`); URL.revokeObjectURL(url);
        }
      } else if (IMAGE_TYPES[file.type]) {
        if (file.size > MAX_IMAGE_BYTES) { setError(`'${file.name}'은(는) 20MB가 넘어요.`); URL.revokeObjectURL(url); continue; }
        next.push({ id: crypto.randomUUID(), file, url, kind: "IMAGE", duration: null });
      } else {
        setError("사진(JPG · PNG · HEIC · WEBP)이나 영상(MP4 · MOV)만 올릴 수 있어요."); URL.revokeObjectURL(url);
      }
    }
    setItems((s) => [...s, ...next]);
    if (input.current) input.current.value = "";
  }

  function remove(id: string) {
    setItems((s) => { const it = s.find((x) => x.id === id); if (it) URL.revokeObjectURL(it.url); return s.filter((x) => x.id !== id); });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() && items.length === 0) { setError("글이나 사진 · 영상을 하나 이상 넣어 주세요."); return; }
    const fd = new FormData();
    fd.set("text", text);
    for (const it of items) { fd.append("files", it.file); fd.append("durations", String(it.duration ?? 0)); }
    // 진행률을 보여주려고 XHR 사용
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/plans/${planId}/histories`);
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100)); };
    xhr.onload = () => {
      const res = (() => { try { return JSON.parse(xhr.responseText); } catch { return {}; } })();
      if (xhr.status >= 200 && xhr.status < 300) { router.push(res.url ?? backHref); router.refresh(); }
      else { setProgress(null); setError(res.error ?? "업로드하지 못했어요. 다시 시도해 주세요."); }
    };
    xhr.onerror = () => { setProgress(null); setError("네트워크 문제로 올리지 못했어요."); };
    setProgress(0);
    xhr.send(fd);
  }

  const busy = progress !== null;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-5 flex h-14 items-center justify-between border-b border-line bg-bg px-3 lg:static lg:mx-0 lg:border-0 lg:px-0">
        <Link href={backHref} aria-label="닫기" className="flex size-11 items-center justify-center text-fg"><Icon name="close" size={22} stroke={2.2} /></Link>
        <h1 className="m-0 text-[17px] font-bold">히스토리 남기기</h1>
        <button type="submit" disabled={busy} className="h-11 cursor-pointer px-2 text-[15px] font-bold text-accent-text disabled:opacity-50">{busy ? `${progress}%` : "올리기"}</button>
      </div>

      <p className="m-0 text-[13px] text-fg-2">{planTitle}</p>

      <div className="grid grid-cols-3 gap-2">
        {items.map((it) => (
          <div key={it.id} className="relative aspect-square overflow-hidden rounded-xl bg-surface-2">
            {it.kind === "VIDEO" ? (
              <video src={it.url} muted playsInline className="size-full object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it.url} alt="" className="size-full object-cover" />
            )}
            {it.kind === "VIDEO" && (
              <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white">
                <Icon name="video" size={12} />0:{String(Math.round(it.duration ?? 0)).padStart(2, "0")}
              </span>
            )}
            <button type="button" onClick={() => remove(it.id)} aria-label="빼기" className="absolute right-1 top-1 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white">
              <Icon name="close" size={14} stroke={2.6} />
            </button>
          </div>
        ))}
        {items.length < MAX_FILES && (
          <button type="button" onClick={() => input.current?.click()} className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-line-strong text-fg-2">
            <Icon name="camera" size={24} />
            <span className="text-xs font-bold">{items.length} / {MAX_FILES}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple hidden onChange={(e) => onPick(e.target.files)} />
      <p className="m-0 text-xs text-fg-2">사진 · 영상 합쳐 {MAX_FILES}개까지 · 영상은 1분 이하</p>

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-fg-2">한 줄 남기기</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} placeholder="오늘 어땠나요?" className="resize-none rounded-xl border border-line px-3.5 py-3 text-[15px] leading-relaxed" />
      </label>

      {error && <p role="alert" className="m-0 text-[13px] font-medium text-danger">{error}</p>}
      {busy && (
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={progress ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="업로드 진행률">
          <div className="h-full bg-accent transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      <button type="submit" disabled={busy} className="h-[54px] cursor-pointer rounded-2xl bg-accent text-base font-bold text-on-accent disabled:opacity-50 lg:hidden">
        {busy ? `올리는 중 ${progress}%` : "올리기"}
      </button>
    </form>
  );
}
