import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";

export const metadata: Metadata = { title: "개인정보처리방침" };

// 정식 출시 전 초안 — 배포 전에 법률 검토 후 교체
export default function PrivacyPage() {
  return (
    <LegalPage title="개인정보처리방침">
      <p>정식 방침은 서비스 공개 전에 게시돼요. 아래는 테스트 기간의 요약이에요.</p>
      <h2>받는 정보</h2>
      <p>카카오 로그인 시 닉네임, 프로필 사진, (동의한 경우) 이메일을 받아요.</p>
      <h2>사진 · 영상 보관</h2>
      <p>올린 사진 · 영상은 로그인한 같은 그룹 멤버만 볼 수 있는 저장소에 보관돼요.</p>
      <h2>탈퇴</h2>
      <p>탈퇴하면 계정 정보가 삭제되고, 남긴 글은 &apos;탈퇴한 멤버&apos;로 표시돼요. 원하면 사진 · 영상도 함께 지울 수 있어요.</p>
    </LegalPage>
  );
}
