import type { Role } from "@/lib/generated/prisma/enums";

// WRITER(작성자)는 예전 역할 — 지금은 모든 멤버가 계획을 만들 수 있어 멤버와 같게 취급
export const ROLE_LABEL: Record<Role, string> = { LEADER: "그룹장", WRITER: "멤버", MEMBER: "멤버" };

/** 계획 고치기: 그 계획의 참여자 또는 그룹장 */
export const canEditPlan = (role: Role, userId: string, plan: { participants: { userId: string }[] }) =>
  role === "LEADER" || plan.participants.some((p) => p.userId === userId);

/** 계획 삭제: 만든 사람 또는 그룹장 */
export const canDeletePlan = (role: Role, userId: string, plan: { createdById: string | null }) =>
  role === "LEADER" || plan.createdById === userId;

/** 멤버 권한 변경 · 내보내기 · 그룹 이름 변경 · 그룹장 위임 */
export const isLeader = (role: Role) => role === "LEADER";
