import { randomInt } from "node:crypto";
import { db } from "@/lib/db";

// 헷갈리는 글자(0 O 1 I L) 제외
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function normalizeCode(input: string) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export async function newInviteCode() {
  for (let i = 0; i < 20; i++) {
    let code = "";
    for (let j = 0; j < 6; j++) code += ALPHABET[randomInt(ALPHABET.length)];
    const exists = await db.group.findUnique({ where: { inviteCode: code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new Error("초대코드를 만들지 못했어요. 다시 시도해 주세요.");
}
