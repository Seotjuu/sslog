import type { Role } from "@/lib/generated/prisma/enums";

export const ROLE_LABEL: Record<Role, string> = { LEADER: "그룹장", WRITER: "작성자", MEMBER: "멤버" };

/** 계획 만들기 · 수정 · 삭제, 공지 고정 */
export const canManagePlans = (role: Role) => role === "LEADER" || role === "WRITER";

/** 멤버 권한 변경 · 내보내기 · 그룹 이름 변경 · 그룹장 위임 */
export const isLeader = (role: Role) => role === "LEADER";
