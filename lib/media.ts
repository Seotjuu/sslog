// 히스토리 업로드 규칙 (사진 · 영상 합쳐 10개, 영상은 1분 이하)
export const MAX_FILES = 10;
export const MAX_VIDEO_SECONDS = 60;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20MB
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024; // 300MB (1분 고화질 기준 여유)

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
};
export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export const mediaUrl = (id: string) => `/api/media/${id}`;
