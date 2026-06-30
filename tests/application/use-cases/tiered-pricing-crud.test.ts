import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateTieredPricingUseCase } from "@application/use-cases/tiered-pricing/UpdateTieredPricingUseCase";
import { DeleteTieredPricingUseCase } from "@application/use-cases/tiered-pricing/DeleteTieredPricingUseCase";
import { GetTieredPricingUseCase } from "@application/use-cases/tiered-pricing/GetTieredPricingUseCase";
import { ListTieredPricingUseCase } from "@application/use-cases/tiered-pricing/ListTieredPricingUseCase";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IShopifyDiscountAPI } from "@application/ports/IShopifyDiscountAPI";

const now = new Date();

function makeTieredPricing(id = "tp-1"): TieredPricing {
  return new TieredPricing({
    id,
    shop: "test.myshopify.com",
    title: "Buy More Save More",
    status: DiscountStatus.draft(),
    productSelection: new ProductSelection("ALL"),
    tiers: [
      new DiscountRule({ id: "t1", quantityRange: new QuantityRange(5, 9), discountValue: new DiscountValue("PERCENTAGE", 10), sortOrder: 0 }),
      new DiscountRule({ id: "t2", quantityRange: new QuantityRange(10), discountValue: new DiscountValue("PERCENTAGE", 20), sortOrder: 1 }),
    ],
    shopifyDiscountId: "gid://shopify/DiscountAutomaticApp/123",
    createdAt: now,
    updatedAt: now,
  });
}

function createMockRepo(): ITieredPricingRepository {
  return {
    save: vi.fn().mockImplementation((entity) => Promise.resolve(entity)),
    findById: vi.fn().mockResolvedValue(makeTieredPricing()),
    findByShop: vi.fn().mockResolvedValue([makeTieredPricing("tp-1"), makeTieredPricing("tp-2")]),
    delete: vi.fn().mockResolvedValue(undefined),
    countByShop: vi.fn().mockResolvedValue(2),
  };
}

function createMockShopifyAPI(): IShopifyDiscountAPI {
  return {
    createAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/123", success: true, errors: [] }),
    updateAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/123", success: true, errors: [] }),
    deleteAutomaticDiscount: vi.fn().mockResolvedValue({ success: true, errors: [] }),
  };
}

describe("UpdateTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: UpdateTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new UpdateTieredPricingUseCase(repo, shopifyAPI);
  });

  it("updates title and saves", async () => {
    const result = await useCase.execute({
      id: "tp-1",
      title: "New Title",
      appliesTo: "ALL",
      tiers: [{ minQuantity: 5, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 }],
    });

    expect(result.title).toBe("New Title");
    expect(repo.save).toHaveBeenCalled();
  });

  it("syncs to Shopify when shopifyDiscountId exists", async () => {
    await useCase.execute({
      id: "tp-1",
      title: "Updated",
      appliesTo: "ALL",
      tiers: [{ minQuantity: 5, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 }],
    });

    expect(shopifyAPI.updateAutomaticDiscount).toHaveBeenCalledTimes(1);
  });

  it("throws when entity not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);

    await expect(useCase.execute({ id: "non-existent" })).rejects.toThrow("not found");
  });
});

describe("DeleteTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: DeleteTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new DeleteTieredPricingUseCase(repo, shopifyAPI);
  });

  it("deletes from Shopify and database", async () => {
    await useCase.execute("tp-1");

    expect(shopifyAPI.deleteAutomaticDiscount).toHaveBeenCalledWith(
      "gid://shopify/DiscountAutomaticApp/123",
    );
    expect(repo.delete).toHaveBeenCalledWith("tp-1");
  });

  it("skips Shopify delete when no shopifyDiscountId", async () => {
    const entityNoShopify = makeTieredPricing();
    entityNoShopify.shopifyDiscountId = undefined;
    vi.mocked(repo.findById).mockResolvedValue(entityNoShopify);

    await useCase.execute("tp-1");

    expect(shopifyAPI.deleteAutomaticDiscount).not.toHaveBeenCalled();
    expect(repo.delete).toHaveBeenCalled();
  });

  it("throws when entity not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute("non-existent")).rejects.toThrow("not found");
  });
});

describe("GetTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let useCase: GetTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new GetTieredPricingUseCase(repo);
  });

  it("returns DTO when found", async () => {
    const result = await useCase.execute("tp-1");
    expect(result).not.toBeNull();
    expect(result!.title).toBe("Buy More Save More");
    expect(result!.tiers).toHaveLength(2);
  });

  it("returns null when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    const result = await useCase.execute("non-existent");
    expect(result).toBeNull();
  });
});

describe("ListTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let useCase: ListTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new ListTieredPricingUseCase(repo);
  });

  it("returns list of DTOs for shop", async () => {
    const result = await useCase.execute("test.myshopify.com");
    expect(result).toHaveLength(2);
    expect(result[0].shop).toBe("test.myshopify.com");
  });

  it("returns empty array when no discounts", async () => {
    vi.mocked(repo.findByShop).mockResolvedValue([]);
    const result = await useCase.execute("empty.myshopify.com");
    expect(result).toHaveLength(0);
  });
});
