// 시간은 DB에 UTC로 저장하고, 화면과 날짜 계산은 한국 시간(KST, UTC+9) 기준
const KST_OFFSET = 9 * 60 * 60 * 1000;
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

export type KstParts = { y: number; m: number; d: number; hh: number; mm: number; dow: number };

export function kst(date: Date): KstParts {
  const t = new Date(date.getTime() + KST_OFFSET);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hh: t.getUTCHours(), mm: t.getUTCMinutes(), dow: t.getUTCDay() };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 'YYYY-MM-DD' (한국 날짜) */
export function kstDateKey(date: Date) {
  const p = kst(date);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** 폼 입력('2026-12-24', '19:00')을 한국 시간으로 읽어 Date로 */
export function fromKstInput(dateStr: string, timeStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = (timeStr || "00:00").split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - KST_OFFSET);
}

export function toDateInput(date: Date) { return kstDateKey(date); }
export function toTimeInput(date: Date) { const p = kst(date); return `${pad(p.hh)}:${pad(p.mm)}`; }

/** 오늘 기준 날짜 차이 (한국 날짜 기준, 자정 단위) */
export function dayDiff(target: Date, now = new Date()) {
  const a = kst(target), b = kst(now);
  return Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 86400000);
}

/** 오늘 0시 (한국 시간) */
export function startOfTodayKst(now = new Date()) {
  const k = new Date(now.getTime() + KST_OFFSET);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST_OFFSET);
}

export function ddayLabel(target: Date, now = new Date()) {
  const n = dayDiff(target, now);
  if (n === 0) return "오늘";
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

/** 계획 단계: 날짜에 따라 자동으로 바뀜 (탭 없음) */
export type Phase = "prep" | "today" | "past";
export function planPhase(startsAt: Date, now = new Date()): Phase {
  const n = dayDiff(startsAt, now);
  return n > 0 ? "prep" : n === 0 ? "today" : "past";
}

export function formatTime(date: Date) {
  const p = kst(date);
  const ampm = p.hh < 12 ? "오전" : "오후";
  const h = p.hh % 12 === 0 ? 12 : p.hh % 12;
  return `${ampm} ${h}:${pad(p.mm)}`;
}

export function formatDate(date: Date, withYear = false) {
  const p = kst(date);
  return `${withYear ? `${p.y}년 ` : ""}${p.m}월 ${p.d}일 (${DAYS[p.dow]})`;
}

export function formatDateTime(date: Date) {
  const p = kst(date);
  return `${p.m}월 ${p.d}일 (${DAYS[p.dow]}) ${pad(p.hh)}:${pad(p.mm)}`;
}

export function formatShort(date: Date) {
  const p = kst(date);
  return `${p.m}.${p.d}`;
}

export function relativeTime(date: Date, now = new Date()) {
  const s = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return formatShort(date);
}

export function minutesLabel(minutes: number) {
  const hh = Math.floor(minutes / 60), mm = minutes % 60;
  const ampm = hh < 12 ? "오전" : "오후";
  const h = hh % 12 === 0 ? 12 : hh % 12;
  return `${ampm} ${h}:${pad(mm)}`;
}

export { DAYS };
