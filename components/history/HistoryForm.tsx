"use client";

import Link from "next/link";
import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { IMAGE_TYPES, MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_TYPES } from "@/lib/media";
import { clampCrop, type Crop, DEFAULT_CROP, loadImage, type Ratio, RATIOS, renderCrop } from "./crop";
import { CropEditor, CropView } from "./CropFrame";

type Picked = {
  id: string;
  file: File;
  url: string;
  kind: "IMAGE" | "VIDEO";
  duration: number | null;
  /** 사진 세로 / 가로. 브라우저가 못 읽는 사진(HEIC 등)은 null → 원본 그대로 업로드 */
  ar: number | null;
  crop: Crop;
};

function readDuration(url: string) {
  return new Promise<number>((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => resolve(v.duration);
    v.onerror = () => reject(new Error("영상을 읽지 못했어요"));
    v.src = url;
  });
}

type Props = {
  title: string;
  /** 제목 아래 한 줄 (계획 이름 등) */
  subtitle?: string;
  backHref: string;
  /** 글 · 파일 목록을 받는 API */
  endpoint: string;
  /** Blob 직접 업로드 토큰을 받는 API */
  uploadUrl: string;
  /** 있으면(배포) 브라우저가 Vercel Blob으로 바로 올리고, 없으면(로컬) 서버로 파일째 보냄 */
  uploadPrefix: string | null;
  placeholder?: string;
};

/** 계획 히스토리 · 추억 올리기 공용 폼 */
export function HistoryForm({ title, subtitle, backHref, endpoint, uploadUrl, uploadPrefix, placeholder = "오늘 어땠나요?" }: Props) {
  const router = useRouter();
  const album = useRef<HTMLInputElement>(null);
  const photoCam = useRef<HTMLInputElement>(null);
  const videoCam = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Picked[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [ratioKey, setRatioKey] = useState<Ratio>("4:5");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ step: "render" } | { step: "upload"; pct: number } | null>(null);
  const ratio = RATIOS[ratioKey];
  const current = items.find((i) => i.id === selected) ?? items[0] ?? null;

  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function onPick(files: FileList | null, input: HTMLInputElement | null) {
    if (!files?.length) return;
    setError(null);
    const next: Picked[] = [];
    for (const file of Array.from(files)) {
      if (items.length + next.length >= MAX_FILES) { setError(`사진 · 영상은 ${MAX_FILES}개까지 올릴 수 있어요.`); break; }
      const url = URL.createObjectURL(file);
      const drop = (msg: string) => { setError(msg); URL.revokeObjectURL(url); };
      if (VIDEO_TYPES[file.type]) {
        try {
          const duration = await readDuration(url);
          if (duration > MAX_VIDEO_SECONDS + 0.5) { drop(`'${file.name}'은(는) 1분이 넘어요. 영상은 1분 이하만 올릴 수 있어요.`); continue; }
          if (file.size > MAX_VIDEO_BYTES) { drop(`'${file.name}'은(는) 용량이 너무 커요.`); continue; }
          next.push({ id: crypto.randomUUID(), file, url, kind: "VIDEO", duration, ar: null, crop: DEFAULT_CROP });
        } catch {
          drop(`'${file.name}' 영상을 읽지 못했어요.`);
          continue;
        }
      } else if (IMAGE_TYPES[file.type] || file.type.startsWith("image/")) {
        if (file.size > MAX_IMAGE_BYTES) { drop(`'${file.name}'은(는) 20MB가 넘어요.`); continue; }
        const ar = await loadImage(url).then((img) => img.naturalHeight / img.naturalWidth, () => null);
        if (ar === null && !IMAGE_TYPES[file.type]) { drop(`'${file.name}'은(는) 올릴 수 없는 사진 형식이에요.`); continue; }
        next.push({ id: crypto.randomUUID(), file, url, kind: "IMAGE", duration: null, ar, crop: ar ? clampCrop(DEFAULT_CROP, ar, ratio) : DEFAULT_CROP });
      } else {
        drop("사진이나 영상(MP4 · MOV)만 올릴 수 있어요.");
        continue;
      }
      urls.current.push(url);
    }
    if (next.length) {
      setItems((s) => [...s, ...next]);
      setSelected(next[0].id);
    }
    if (input) input.value = "";
  }

  function remove(id: string) {
    setItems((s) => {
      const rest = s.filter((x) => x.id !== id);
      if (selected === id) setSelected(rest[0]?.id ?? null);
      return rest;
    });
  }

  function changeRatio(key: Ratio) {
    setRatioKey(key);
    setItems((s) => s.map((it) => (it.ar ? { ...it, crop: clampCrop(it.crop, it.ar, RATIOS[key]) } : it)));
  }

  function setCrop(id: string, crop: Crop) {
    setItems((s) => s.map((it) => (it.id === id ? { ...it, crop } : it)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() && items.length === 0) { setError("글이나 사진 · 영상을 하나 이상 넣어 주세요."); return; }
    setError(null);
    setStatus({ step: "render" });
    let files: { file: File; duration: number | null }[];
    try {
      files = [];
      for (const it of items) {
        const file = it.kind === "IMAGE" && it.ar ? await renderCrop(it.url, it.file.name, it.crop, ratio) : it.file;
        files.push({ file, duration: it.duration });
      }
    } catch {
      setStatus(null);
      setError("사진을 정리하지 못했어요. 다시 시도해 주세요.");
      return;
    }
    const done = (url?: string) => { router.push(url ?? backHref); router.refresh(); };
    setStatus({ step: "upload", pct: 0 });

    if (uploadPrefix) {
      // 배포: 파일마다 Blob으로 직접 올린 뒤, 경로만 서버에 알림
      const total = files.reduce((n, f) => n + f.file.size, 0) || 1;
      const loaded = files.map(() => 0);
      try {
        const uploaded: { pathname: string; duration: number | null }[] = [];
        for (let i = 0; i < files.length; i++) {
          const { file, duration } = files[i];
          const ext = IMAGE_TYPES[file.type] ?? VIDEO_TYPES[file.type] ?? file.name.split(".").pop() ?? "bin";
          const blob = await upload(`${uploadPrefix}${crypto.randomUUID()}.${ext}`, file, {
            access: "private",
            handleUploadUrl: uploadUrl,
            contentType: file.type,
            multipart: file.size > 20 * 1024 * 1024,
            onUploadProgress: (p) => {
              loaded[i] = p.loaded;
              setStatus({ step: "upload", pct: Math.min(99, Math.round((loaded.reduce((a, b) => a + b, 0) / total) * 100)) });
            },
          });
          uploaded.push({ pathname: blob.pathname, duration });
        }
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, files: uploaded }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "업로드하지 못했어요. 다시 시도해 주세요.");
        done(json.url);
      } catch (err) {
        setStatus(null);
        setError(err instanceof Error && err.message ? err.message : "업로드하지 못했어요. 다시 시도해 주세요.");
      }
      return;
    }

    // 로컬: multipart로 서버에 보냄 (진행률 때문에 XHR)
    const fd = new FormData();
    fd.set("text", text);
    for (const f of files) { fd.append("files", f.file); fd.append("durations", String(f.duration ?? 0)); }
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setStatus({ step: "upload", pct: Math.round((ev.loaded / ev.total) * 100) }); };
    xhr.onload = () => {
      const res = (() => { try { return JSON.parse(xhr.responseText); } catch { return {}; } })();
      if (xhr.status >= 200 && xhr.status < 300) done(res.url);
      else { setStatus(null); setError(res.error ?? "업로드하지 못했어요. 다시 시도해 주세요."); }
    };
    xhr.onerror = () => { setStatus(null); setError("네트워크 문제로 올리지 못했어요."); };
    xhr.send(fd);
  }

  const busy = status !== null;
  const busyLabel = status?.step === "render" ? "사진 정리 중…" : status ? `올리는 중 ${status.pct}%` : "";
  const hasImage = items.some((i) => i.kind === "IMAGE" && i.ar);
  const full = items.length >= MAX_FILES;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-5 flex h-14 items-center justify-between border-b border-line bg-bg px-3 lg:static lg:mx-0 lg:border-0 lg:px-0">
        <Link href={backHref} aria-label="닫기" className="flex size-11 items-center justify-center text-fg"><Icon name="close" size={22} stroke={2.2} /></Link>
        <h1 className="m-0 text-[17px] font-bold">{title}</h1>
        <button type="submit" disabled={busy} className="h-11 cursor-pointer px-2 text-[15px] font-bold text-accent-text disabled:opacity-50">{busy ? "…" : "올리기"}</button>
      </div>

      {subtitle && <p className="m-0 text-[13px] text-fg-2">{subtitle}</p>}

      {current && (
        <section aria-label="사진 편집" className="sl-up flex flex-col gap-3">
          {hasImage && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-fg-2">드래그로 위치, 두 손가락 · 슬라이더로 크기 조정</span>
              <div role="radiogroup" aria-label="사진 비율" className="flex rounded-[10px] bg-surface-2 p-[3px]">
                {(Object.keys(RATIOS) as Ratio[]).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={ratioKey === k} onClick={() => changeRatio(k)} className={`h-8 cursor-pointer rounded-lg px-3 text-[13px] ${ratioKey === k ? "bg-surface font-bold text-fg" : "font-medium text-fg-2"}`}>{k}</button>
                ))}
              </div>
            </div>
          )}
          <div className="mx-auto w-full max-w-[480px]">
            {current.kind === "VIDEO" ? (
              <div className="flex flex-col gap-2">
                <video key={current.id} src={current.url} controls playsInline className="max-h-[60vh] w-full rounded-2xl bg-black" />
                <span className="text-xs text-fg-2">영상은 원본 그대로 올라가요</span>
              </div>
            ) : current.ar ? (
              <CropEditor key={current.id} url={current.url} ar={current.ar} ratio={ratio} crop={current.crop} onChange={(c) => setCrop(current.id, c)} />
            ) : (
              <div className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl bg-surface-2 text-center">
                <Icon name="camera" size={28} />
                <span className="text-sm font-bold">{current.file.name}</span>
                <span className="text-xs text-fg-2">이 브라우저에선 미리보기가 안 돼서 원본 그대로 올라가요</span>
              </div>
            )}
          </div>
        </section>
      )}

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0" role="list" aria-label={`고른 사진 · 영상 ${items.length}개`}>
        {items.map((it, i) => {
          const on = current?.id === it.id;
          return (
            <div key={it.id} role="listitem" className="relative shrink-0">
              <button type="button" onClick={() => setSelected(it.id)} aria-label={`${i + 1}번째 ${it.kind === "VIDEO" ? "영상" : "사진"} 편집`} aria-pressed={on} className={`block w-[72px] cursor-pointer overflow-hidden rounded-xl border-2 ${on ? "border-accent" : "border-transparent"}`}>
                {it.kind === "VIDEO" ? (
                  <span className="relative block bg-black" style={{ aspectRatio: ratio }}>
                    <video src={it.url} muted playsInline preload="metadata" className="size-full object-cover" />
                    <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1 text-[10px] font-bold text-white">0:{String(Math.round(it.duration ?? 0)).padStart(2, "0")}</span>
                  </span>
                ) : it.ar ? (
                  <CropView url={it.url} ar={it.ar} ratio={ratio} crop={it.crop} />
                ) : (
                  <span className="flex items-center justify-center bg-surface-2 text-[10px] text-fg-2" style={{ aspectRatio: ratio }}>사진</span>
                )}
              </button>
              <button type="button" onClick={() => remove(it.id)} aria-label={`${i + 1}번째 빼기`} className="absolute -right-1.5 -top-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-bg bg-fg text-bg">
                <Icon name="close" size={12} stroke={3} />
              </button>
            </div>
          );
        })}
        {!full && (
          <button type="button" onClick={() => album.current?.click()} className="flex w-[72px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-line-strong text-fg-2" style={{ aspectRatio: ratio }}>
            <Icon name="plus" size={20} />
            <span className="text-[11px] font-bold">{items.length}/{MAX_FILES}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button type="button" disabled={full} onClick={() => album.current?.click()} className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-surface text-[13px] font-bold disabled:opacity-40">
          <Icon name="memory" size={18} />앨범
        </button>
        <button type="button" disabled={full} onClick={() => photoCam.current?.click()} className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-surface text-[13px] font-bold disabled:opacity-40">
          <Icon name="camera" size={18} />사진 찍기
        </button>
        <button type="button" disabled={full} onClick={() => videoCam.current?.click()} className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-surface text-[13px] font-bold disabled:opacity-40">
          <Icon name="video" size={18} />영상 찍기
        </button>
      </div>
      <input ref={album} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple hidden onChange={(e) => onPick(e.target.files, e.currentTarget)} />
      <input ref={photoCam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onPick(e.target.files, e.currentTarget)} />
      <input ref={videoCam} type="file" accept="video/*" capture="environment" hidden onChange={(e) => onPick(e.target.files, e.currentTarget)} />
      <p className="m-0 text-xs text-fg-2">사진 · 영상 합쳐 {MAX_FILES}개까지 · 영상은 1분 이하 · 카메라는 폰에서 바로 열려요</p>

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-fg-2">한 줄 남기기</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} placeholder={placeholder} className="resize-none rounded-xl border border-line px-3.5 py-3 text-[15px] leading-relaxed" />
      </label>

      {error && <p role="alert" className="m-0 text-[13px] font-medium text-danger">{error}</p>}
      {status?.step === "upload" && (
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={status.pct} aria-valuemin={0} aria-valuemax={100} aria-label="업로드 진행률">
          <div className="h-full bg-accent transition-[width]" style={{ width: `${status.pct}%` }} />
        </div>
      )}
      <button type="submit" disabled={busy} className="h-[54px] cursor-pointer rounded-2xl bg-accent text-base font-bold text-on-accent disabled:opacity-50">
        {busy ? busyLabel : "올리기"}
      </button>
    </form>
  );
}
