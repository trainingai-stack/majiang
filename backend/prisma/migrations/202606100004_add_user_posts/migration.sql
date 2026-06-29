-- CreateTable
CREATE TABLE "UserPost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "images" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
    "gameId" TEXT,
    "scoreSummary" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserPost_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserPostLike" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserPostLike_postId_fkey" FOREIGN KEY ("postId") REFERENCES "UserPost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserPostLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserPostComment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserPostComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "UserPost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserPostComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "UserPost_authorId_createdAt_idx" ON "UserPost"("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "UserPost_visibility_createdAt_idx" ON "UserPost"("visibility", "createdAt");

-- CreateIndex
CREATE INDEX "UserPost_gameId_idx" ON "UserPost"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPostLike_postId_userId_key" ON "UserPostLike"("postId", "userId");

-- CreateIndex
CREATE INDEX "UserPostLike_userId_createdAt_idx" ON "UserPostLike"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserPostComment_postId_createdAt_idx" ON "UserPostComment"("postId", "createdAt");

-- CreateIndex
CREATE INDEX "UserPostComment_userId_createdAt_idx" ON "UserPostComment"("userId", "createdAt");
