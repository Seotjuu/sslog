-- 계획 없이 올리는 추억: 히스토리가 그룹에 직접 속하고, 계획은 선택

-- AlterTable: 기존 히스토리는 계획의 그룹으로 채운 뒤 필수로
ALTER TABLE "History" ADD COLUMN "groupId" TEXT;
UPDATE "History" AS h SET "groupId" = p."groupId" FROM "Plan" AS p WHERE h."planId" = p."id";
ALTER TABLE "History" ALTER COLUMN "groupId" SET NOT NULL;
ALTER TABLE "History" ALTER COLUMN "planId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "History_groupId_createdAt_idx" ON "History"("groupId", "createdAt");

-- AddForeignKey
ALTER TABLE "History" ADD CONSTRAINT "History_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
