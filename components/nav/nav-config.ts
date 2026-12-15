import type { IconName } from "@/components/ui/Icon";

export type Section = "home" | "archive" | "manage" | "me";

export function tabs(groupId: string | null) {
  const g = groupId ? `/g/${groupId}` : "/groups";
  return [
    { key: "home" as Section, label: "홈", icon: "home" as IconName, href: g },
    { key: "archive" as Section, label: "추억", icon: "memory" as IconName, href: groupId ? `${g}/archive` : "/groups" },
    { key: "manage" as Section, label: "그룹", icon: "group" as IconName, href: groupId ? `${g}/manage` : "/groups" },
    { key: "me" as Section, label: "프로필", icon: "profile" as IconName, href: "/me" },
  ];
}

export function sectionOf(path: string): Section {
  if (path.startsWith("/me")) return "me";
  if (/^\/g\/[^/]+\/archive/.test(path)) return "archive";
  if (/^\/g\/[^/]+\/manage/.test(path)) return "manage";
  return "home";
}
