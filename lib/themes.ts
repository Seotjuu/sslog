export const THEMES = [
  { id: "white", label: "화이트", bg: "#FFFFFF", accent: "#111114" },
  { id: "mint", label: "민트", bg: "#E6F7F1", accent: "#2FD3AE" },
  { id: "pink", label: "체리 핑크", bg: "#FFEFF3", accent: "#FF7FA3" },
  { id: "peach", label: "피치", bg: "#FFF2E8", accent: "#FFA36B" },
  { id: "lemon", label: "레몬", bg: "#FFFBE3", accent: "#FFD84D" },
  { id: "sky", label: "스카이", bg: "#EAF4FF", accent: "#6CB4FF" },
  { id: "lavender", label: "라벤더", bg: "#F3EEFF", accent: "#A78BFA" },
  { id: "gray", label: "라이트 그레이", bg: "#F1F2F4", accent: "#3A3F4A" },
  { id: "dark", label: "다크", bg: "#121417", accent: "#3DDBB5" },
  { id: "black", label: "블랙 (OLED)", bg: "#000000", accent: "#A78BFA" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"] | "auto";

export const THEME_IDS = new Set<string>([...THEMES.map((t) => t.id), "auto"]);

export function themeClass(id: string | null | undefined) {
  const t = id && THEME_IDS.has(id) ? id : "white";
  return `sl t-${t}`;
}

export const THEME_COOKIE = "sslog-theme";
