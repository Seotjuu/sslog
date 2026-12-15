-- 추억 고정 (그룹당 3개, 앱에서 제한)
ALTER TABLE "History" ADD COLUMN "pinnedAt" TIMESTAMP(3);
