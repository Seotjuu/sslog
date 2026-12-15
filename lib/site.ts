/** 사이트 이름 · 소개 · 링크 미리보기 공통 값 */
export const SITE_NAME = "SSLOG";
export const DESCRIPTION = "약속부터 추억까지, 우리 그룹만의 공간. 친구들과 계획을 세우고 사진 · 영상으로 추억을 남겨요.";

// 링크 미리보기 이미지 주소를 만들 기준 (운영 주소, 없으면 로컬)
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT ?? 3000}`;

// 카카오 스크랩이 안정적이도록 쿼리 없는 고정 주소(public/og.png)
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, type: "image/png", alt: SITE_NAME };

/** 페이지별 링크 미리보기 (openGraph는 통째로 덮어써지므로 사진 · 사이트 이름까지 함께) */
export function shareMeta(title: string, description = DESCRIPTION) {
  return {
    openGraph: { type: "website" as const, siteName: SITE_NAME, locale: "ko_KR", title, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image" as const, title, description, images: [OG_IMAGE] },
  };
}
