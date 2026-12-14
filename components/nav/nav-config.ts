import type { IconName } from "@/components/ui/Icon";

export type Section = "home" | "archive" | "manage" | "me";

export type SubOption = { label: string; href: string; match: (path: string, query: URLSearchParams) => boolean };

export function tabs(groupId: string | null) {
  const g = groupId ? `/g/${groupId}` : "/groups";
  return [
    { key: "home" as Section, label: "홈", icon: "home" as IconName, href: g },
    { key: "archive" as Section, label: "추억", icon: "memory" as IconName, href: groupId ? `${g}/archive` : "/groups" },
    { key: "manage" as Section, label: "그룹", icon: "group" as IconName, href: groupId ? `${g}/manage` : "/groups" },
    { key: "me" as Section, label: "프로필", icon: "profile" as IconName, href: "/me" },
  ];
}

/** 홈 외 탭에 들어가면 하단 바가 '뒤로 + 그 탭의 옵션'으로 바뀜 */
export function subOptions(section: Section, groupId: string | null): SubOption[] {
  const g = `/g/${groupId}`;
  switch (section) {
    case "archive":
      return [
        { label: "타임라인", href: `${g}/archive`, match: (_, q) => !q.get("view") || q.get("view") === "timeline" },
        { label: "앨범", href: `${g}/archive?view=album`, match: (_, q) => q.get("view") === "album" },
        { label: "동영상", href: `${g}/archive?view=video`, match: (_, q) => q.get("view") === "video" },
      ];
    case "manage":
      return [
        { label: "멤버", href: `${g}/manage`, match: (_, q) => !q.get("tab") || q.get("tab") === "members" },
        { label: "초대코드", href: `${g}/manage?tab=invite`, match: (_, q) => q.get("tab") === "invite" },
        { label: "그룹 설정", href: `${g}/manage?tab=settings`, match: (_, q) => q.get("tab") === "settings" },
      ];
    case "me":
      return [
        { label: "내 정보", href: "/me", match: (p) => p === "/me" },
        { label: "알림", href: "/me/notifications", match: (p) => p.startsWith("/me/notifications") },
        { label: "테마", href: "/me/theme", match: (p) => p.startsWith("/me/theme") },
      ];
    default:
      return [];
  }
}

export function sectionOf(path: string): Section {
  if (path.startsWith("/me")) return "me";
  if (/^\/g\/[^/]+\/archive/.test(path)) return "archive";
  if (/^\/g\/[^/]+\/manage/.test(path)) return "manage";
  return "home";
}
