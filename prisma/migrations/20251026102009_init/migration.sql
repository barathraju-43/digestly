-- CreateTable
CREATE TABLE "ContentItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT,
    "contentType" TEXT DEFAULT 'article',
    "rawContent" TEXT,
    "summary" TEXT,
    "keyPoints" JSONB,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "source" TEXT DEFAULT 'email',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "ContentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Digest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "digestDate" TIMESTAMP(3) NOT NULL,
    "items" JSONB NOT NULL,
    "htmlContent" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Digest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSetting" (
    "userId" TEXT NOT NULL,
    "digestTime" TEXT DEFAULT '18:00',
    "timezone" TEXT DEFAULT 'UTC',
    "maxItemsPerDigest" INTEGER NOT NULL DEFAULT 10,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSetting_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "ContentItem_userId_status_idx" ON "ContentItem"("userId", "status");

-- CreateIndex
CREATE INDEX "ContentItem_userId_createdAt_idx" ON "ContentItem"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContentItem_userId_url_key" ON "ContentItem"("userId", "url");
