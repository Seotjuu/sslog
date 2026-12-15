/**
 * 인스타그램식 사진 자르기 계산.
 * 단위: 프레임 너비 = 1. 프레임 높이 = 1 / ratio (ratio = 너비 / 높이).
 * s = 1 이면 사진 너비가 프레임 너비와 같음(양옆 기준 맞춤). s < 1 이면 줌아웃.
 * ox, oy = 프레임 중심에서 사진 중심까지 거리.
 */
export type Crop = { s: number; ox: number; oy: number };
export type Ratio = "1:1" | "4:5";
export const RATIOS: Record<Ratio, number> = { "1:1": 1, "4:5": 4 / 5 };
export const DEFAULT_CROP: Crop = { s: 1, ox: 0, oy: 0 };
export const MAX_SCALE = 4;

/** 가장 많이 줌아웃했을 때: 사진 전체가 프레임 안에 들어오는 크기 (양옆 맞춤보다 커지진 않음) */
export function minScale(ar: number, ratio: number) {
  return Math.min(1, 1 / ratio / ar);
}

/** 사진이 프레임보다 크면 빈틈이 안 생기게, 작으면 프레임 밖으로 안 나가게 */
export function clampCrop(c: Crop, ar: number, ratio: number): Crop {
  const s = Math.min(MAX_SCALE, Math.max(minScale(ar, ratio), c.s));
  const mx = Math.abs(s - 1) / 2;
  const my = Math.abs(s * ar - 1 / ratio) / 2;
  return { s, ox: Math.min(mx, Math.max(-mx, c.ox)), oy: Math.min(my, Math.max(-my, c.oy)) };
}

export function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("이미지를 읽지 못했어요"));
    img.src = url;
  });
}

/** 자른 결과를 JPEG로 만들어 업로드 (줌아웃으로 생긴 여백은 흰색) */
export async function renderCrop(url: string, name: string, crop: Crop, ratio: number, width = 1440): Promise<File> {
  const img = await loadImage(url);
  const height = Math.round(width / ratio);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  const dw = crop.s * width;
  const dh = dw * (img.naturalHeight / img.naturalWidth);
  ctx.drawImage(img, width / 2 + crop.ox * width - dw / 2, height / 2 + crop.oy * width - dh / 2, dw, dh);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
  if (!blob) throw new Error("사진을 만들지 못했어요");
  return new File([blob], name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}
