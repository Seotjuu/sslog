import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Kakao from "next-auth/providers/kakao";
import { db } from "@/lib/db";

export const kakaoEnabled = Boolean(process.env.AUTH_KAKAO_ID);

const providers: Provider[] = [];

if (kakaoEnabled) {
  providers.push(
    Kakao({
      // 카카오 동의 항목: 닉네임 · 프로필 사진
      profile(profile) {
        const p = profile.kakao_account?.profile;
        return {
          id: String(profile.id),
          name: p?.nickname ?? "이름 없음",
          image: p?.profile_image_url ?? null,
          email: profile.kakao_account?.email ?? null,
        };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: PrismaAdapter(db as any),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers,
  logger: {
    error(error) {
      // AUTH_SECRET이 바뀌어 예전 쿠키를 못 푸는 경우: 로그아웃 상태로 처리되니 오류로 남기지 않음
      if ((error as { type?: string }).type === "JWTSessionError") return;
      console.error(error);
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
  events: {
    // 카카오 프로필은 매번 최신으로 기억하고, 사용자가 직접 바꾸지 않았다면 표시 이름 · 사진도 따라감
    async signIn({ user, account }) {
      if (account?.provider !== "kakao" || !user.id) return;
      const current = await db.user.findUnique({ where: { id: user.id } });
      if (!current) return;
      await db.user.update({
        where: { id: user.id },
        data: {
          kakaoName: user.name,
          kakaoImage: user.image,
          ...(current.nameEdited ? {} : { name: user.name }),
          ...(current.imageEdited ? {} : { image: user.image }),
        },
      });
    },
  },
});
