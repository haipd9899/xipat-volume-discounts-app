import type { AdminApiContext } from "@shopify/shopify-app-react-router/server";
import prisma from "../../db.server";

// Repositories
import { PrismaTieredPricingRepository } from "@infrastructure/database/repositories/PrismaTieredPricingRepository";
import { PrismaBundleDiscountRepository } from "@infrastructure/database/repositories/PrismaBundleDiscountRepository";
import { PrismaBuyXGetYRepository } from "@infrastructure/database/repositories/PrismaBuyXGetYRepository";

// Shopify adapters
import { ShopifyDiscountAPIClient } from "@infrastructure/shopify/ShopifyDiscountAPIClient";
import { DiscountSyncService } from "@infrastructure/shopify/DiscountSyncService";

// Tiered Pricing use cases
import { CreateTieredPricingUseCase } from "@application/use-cases/tiered-pricing/CreateTieredPricingUseCase";
import { UpdateTieredPricingUseCase } from "@application/use-cases/tiered-pricing/UpdateTieredPricingUseCase";
import { DeleteTieredPricingUseCase } from "@application/use-cases/tiered-pricing/DeleteTieredPricingUseCase";
import { GetTieredPricingUseCase } from "@application/use-cases/tiered-pricing/GetTieredPricingUseCase";
import { ListTieredPricingUseCase } from "@application/use-cases/tiered-pricing/ListTieredPricingUseCase";

// Bundle Discount use cases
import { CreateBundleDiscountUseCase } from "@application/use-cases/bundle-discount/CreateBundleDiscountUseCase";
import { UpdateBundleDiscountUseCase } from "@application/use-cases/bundle-discount/UpdateBundleDiscountUseCase";
import { DeleteBundleDiscountUseCase } from "@application/use-cases/bundle-discount/DeleteBundleDiscountUseCase";
import { GetBundleDiscountUseCase } from "@application/use-cases/bundle-discount/GetBundleDiscountUseCase";
import { ListBundleDiscountsUseCase } from "@application/use-cases/bundle-discount/ListBundleDiscountsUseCase";

// Buy X Get Y use cases
import { CreateBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/CreateBuyXGetYUseCase";
import { UpdateBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/UpdateBuyXGetYUseCase";
import { DeleteBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/DeleteBuyXGetYUseCase";
import { GetBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/GetBuyXGetYUseCase";
import { ListBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/ListBuyXGetYUseCase";

export interface AppContainer {
  // Sync
  discountSync: DiscountSyncService;

  // Tiered Pricing
  createTieredPricing: CreateTieredPricingUseCase;
  updateTieredPricing: UpdateTieredPricingUseCase;
  deleteTieredPricing: DeleteTieredPricingUseCase;
  getTieredPricing: GetTieredPricingUseCase;
  listTieredPricing: ListTieredPricingUseCase;

  // Bundle Discount
  createBundleDiscount: CreateBundleDiscountUseCase;
  updateBundleDiscount: UpdateBundleDiscountUseCase;
  deleteBundleDiscount: DeleteBundleDiscountUseCase;
  getBundleDiscount: GetBundleDiscountUseCase;
  listBundleDiscounts: ListBundleDiscountsUseCase;

  // Buy X Get Y
  createBuyXGetY: CreateBuyXGetYUseCase;
  updateBuyXGetY: UpdateBuyXGetYUseCase;
  deleteBuyXGetY: DeleteBuyXGetYUseCase;
  getBuyXGetY: GetBuyXGetYUseCase;
  listBuyXGetY: ListBuyXGetYUseCase;
}

/**
 * Creates the DI container with all use cases wired up.
 *
 * Usage in routes:
 * ```ts
 * const { admin, session } = await authenticate.admin(request);
 * const container = createContainer(admin, session.shop);
 * const result = await container.createTieredPricing.execute(session.shop, input);
 * ```
 */
export function createContainer(
  admin: AdminApiContext,
  shop: string,
): AppContainer {
  const db = prisma;

  // Repositories (shop-scoped for cross-tenant data isolation)
  const tieredPricingRepo = new PrismaTieredPricingRepository(db, shop);
  const bundleDiscountRepo = new PrismaBundleDiscountRepository(db, shop);
  const buyXGetYRepo = new PrismaBuyXGetYRepository(db, shop);

  // Shopify adapters
  const shopifyDiscountAPI = new ShopifyDiscountAPIClient(admin);
  const discountSync = new DiscountSyncService(admin, tieredPricingRepo, bundleDiscountRepo, buyXGetYRepo);

  // Wire use cases
  return {
    discountSync,
    // Tiered Pricing
    createTieredPricing: new CreateTieredPricingUseCase(tieredPricingRepo, discountSync),
    updateTieredPricing: new UpdateTieredPricingUseCase(tieredPricingRepo, discountSync),
    deleteTieredPricing: new DeleteTieredPricingUseCase(tieredPricingRepo, discountSync),
    getTieredPricing: new GetTieredPricingUseCase(tieredPricingRepo),
    listTieredPricing: new ListTieredPricingUseCase(tieredPricingRepo),

    // Bundle Discount
    createBundleDiscount: new CreateBundleDiscountUseCase(bundleDiscountRepo, discountSync),
    updateBundleDiscount: new UpdateBundleDiscountUseCase(bundleDiscountRepo, discountSync),
    deleteBundleDiscount: new DeleteBundleDiscountUseCase(bundleDiscountRepo, discountSync),
    getBundleDiscount: new GetBundleDiscountUseCase(bundleDiscountRepo),
    listBundleDiscounts: new ListBundleDiscountsUseCase(bundleDiscountRepo),

    // Buy X Get Y
    createBuyXGetY: new CreateBuyXGetYUseCase(buyXGetYRepo, discountSync),
    updateBuyXGetY: new UpdateBuyXGetYUseCase(buyXGetYRepo, discountSync),
    deleteBuyXGetY: new DeleteBuyXGetYUseCase(buyXGetYRepo, discountSync),
    getBuyXGetY: new GetBuyXGetYUseCase(buyXGetYRepo),
    listBuyXGetY: new ListBuyXGetYUseCase(buyXGetYRepo),
  };
}
