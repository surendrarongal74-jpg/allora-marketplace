CREATE TABLE "StudyGame" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "language" TEXT NOT NULL DEFAULT 'English',
  "questions" JSONB NOT NULL,
  "status" "ListingStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "publisherId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StudyGame_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StudyGame_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "Publisher"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "StudyGame_slug_key" ON "StudyGame"("slug");
CREATE INDEX "StudyGame_status_subject_createdAt_idx" ON "StudyGame"("status", "subject", "createdAt");
CREATE INDEX "StudyGame_publisherId_createdAt_idx" ON "StudyGame"("publisherId", "createdAt");
