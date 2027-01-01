-- Aprovação de arte: mídia nasce pendente, decisão com motivo e histórico.
-- Mídias existentes ficam PENDING de propósito: nenhuma arte antiga é
-- aprovada retroativamente sem revisão do operador.
CREATE TYPE "MediaApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');
CREATE TYPE "MediaReviewDecision" AS ENUM ('SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

ALTER TABLE "Media" ADD COLUMN "approvalStatus" "MediaApprovalStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Media" ADD COLUMN "reviewReason" TEXT;
ALTER TABLE "Media" ADD COLUMN "reviewedAt" TIMESTAMP(3);
ALTER TABLE "Media" ADD COLUMN "reviewedById" TEXT;

CREATE TABLE "MediaReview" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "decision" "MediaReviewDecision" NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MediaReview_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Media_approvalStatus_idx" ON "Media"("approvalStatus");
CREATE INDEX "MediaReview_mediaId_createdAt_idx" ON "MediaReview"("mediaId", "createdAt");

ALTER TABLE "Media" ADD CONSTRAINT "Media_reviewedById_fkey"
    FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MediaReview" ADD CONSTRAINT "MediaReview_mediaId_fkey"
    FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaReview" ADD CONSTRAINT "MediaReview_reviewerId_fkey"
    FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
