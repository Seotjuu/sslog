import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Kakao from "next-auth/providers/kakao";
import { db } from "@/lib/db";

export const kakaoEnabled = Boolean(process.env.AUTH_KAKAO_ID);
export const devLoginEnabled = process.env.AUTH_DEV_LOGIN === "1" && process.env.NODE_ENV !== "production";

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

if (devLoginEnabled) {
  // 개발용: 카카오 키 없이 이름만으로 로그인 (배포 환경에서는 꺼짐)
  providers.push(
    Credentials({
      id: "dev",
      name: "개발용 로그인",
      credentials: { name: { label: "이름", type: "text" } },
      async authorize(credentials) {
        const name = String(credentials?.name ?? "").trim().slice(0, 20);
        if (!name) return null;
        const email = `dev-${encodeURIComponent(name)}@sslog.local`;
        const user = await db.user.upsert({
          where: { email },
          update: {},
          create: { email, name, kakaoName: name },
        });
        return { id: user.id, name: user.name, email: user.email };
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
