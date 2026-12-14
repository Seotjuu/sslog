import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";

export const metadata: Metadata = { title: "이용약관" };

// 정식 출시 전 초안 — 배포 전에 법률 검토 후 교체
export default function TermsPage() {
  return (
    <LegalPage title="이용약관">
      <p>정식 약관은 서비스 공개 전에 게시돼요. 아래는 테스트 기간의 요약이에요.</p>
      <h2>서비스</h2>
      <p>SSLOG는 초대코드로 모인 그룹이 약속을 정하고, 그날의 사진 · 영상과 글을 함께 보관하는 서비스예요.</p>
      <h2>올리는 콘텐츠</h2>
      <p>올린 사진 · 영상과 글은 같은 그룹 멤버에게만 보여요. 다른 사람의 권리를 침해하는 콘텐츠는 올리지 말아 주세요.</p>
      <h2>테스트 기간</h2>
      <p>테스트 기간에는 데이터가 초기화될 수 있어요.</p>
    </LegalPage>
  );
}
