-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" DATETIME,
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT
);

-- CreateTable
CREATE TABLE "TieredPricing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "appliesTo" TEXT NOT NULL,
    "productIds" TEXT,
    "collectionIds" TEXT,
    "shopifyDiscountId" TEXT,
    "startsAt" DATETIME,
    "endsAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Tier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tieredPricingId" TEXT NOT NULL,
    "minQuantity" INTEGER NOT NULL,
    "maxQuantity" INTEGER,
    "discountType" TEXT NOT NULL,
    "discountValue" REAL NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Tier_tieredPricingId_fkey" FOREIGN KEY ("tieredPricingId") REFERENCES "TieredPricing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BundleDiscount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "shopifyDiscountId" TEXT,
    "discountType" TEXT NOT NULL,
    "discountValue" REAL NOT NULL,
    "startsAt" DATETIME,
    "endsAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "BundleProduct" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bundleDiscountId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantId" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "BundleProduct_bundleDiscountId_fkey" FOREIGN KEY ("bundleDiscountId") REFERENCES "BundleDiscount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BuyXGetY" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "shopifyDiscountId" TEXT,
    "buyType" TEXT NOT NULL,
    "buyProductIds" TEXT,
    "buyCollectionIds" TEXT,
    "buyQuantity" INTEGER NOT NULL,
    "getType" TEXT NOT NULL,
    "getProductIds" TEXT,
    "getCollectionIds" TEXT,
    "getQuantity" INTEGER NOT NULL,
    "discountType" TEXT NOT NULL,
    "discountValue" REAL NOT NULL,
    "maxUses" INTEGER,
    "startsAt" DATETIME,
    "endsAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Session_shop_idx" ON "Session"("shop");

-- CreateIndex
CREATE INDEX "TieredPricing_shop_idx" ON "TieredPricing"("shop");

-- CreateIndex
CREATE INDEX "TieredPricing_status_idx" ON "TieredPricing"("status");

-- CreateIndex
CREATE INDEX "Tier_tieredPricingId_idx" ON "Tier"("tieredPricingId");

-- CreateIndex
CREATE INDEX "BundleDiscount_shop_idx" ON "BundleDiscount"("shop");

-- CreateIndex
CREATE INDEX "BundleDiscount_status_idx" ON "BundleDiscount"("status");

-- CreateIndex
CREATE INDEX "BundleProduct_bundleDiscountId_idx" ON "BundleProduct"("bundleDiscountId");

-- CreateIndex
CREATE INDEX "BuyXGetY_shop_idx" ON "BuyXGetY"("shop");

-- CreateIndex
CREATE INDEX "BuyXGetY_status_idx" ON "BuyXGetY"("status");
