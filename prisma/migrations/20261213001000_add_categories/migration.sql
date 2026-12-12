-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE INDEX "Category_sortOrder_idx" ON "Category"("sortOrder");

INSERT INTO "Category" ("id", "name", "slug", "sortOrder", "createdAt", "updatedAt") VALUES
('cat_smartphones','Smartphones','SMARTPHONES',10,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('cat_chargers_cables','Chargers & Cables','CHARGERS_CABLES',20,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('cat_earbuds_audio','Earbuds & Audio','EARBUDS_AUDIO',30,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('cat_cases_covers','Cases & Covers','CASES_COVERS',40,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('cat_smartwatches','Smartwatches','SMARTWATCHES',50,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('cat_accessories','Accessories','ACCESSORIES',60,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
