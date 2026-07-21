CREATE TABLE "review_votes" (
    "id" UUID NOT NULL,
    "reviewId" UUID NOT NULL,
    "userId" UUID,
    "voterKey" TEXT NOT NULL,
    "isHelpful" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "review_votes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "review_votes_reviewId_voterKey_key" ON "review_votes"("reviewId", "voterKey");
CREATE INDEX "review_votes_reviewId_idx" ON "review_votes"("reviewId");
CREATE INDEX "review_votes_userId_idx" ON "review_votes"("userId");

ALTER TABLE "review_votes"
ADD CONSTRAINT "review_votes_reviewId_fkey"
FOREIGN KEY ("reviewId") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
