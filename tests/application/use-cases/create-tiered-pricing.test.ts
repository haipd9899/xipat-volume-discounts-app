import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateTieredPricingUseCase } from "@application/use-cases/tiered-pricing/CreateTieredPricingUseCase";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IDiscountSyncPort } from "@application/ports/IDiscountSyncPort";
import type { CreateTieredPricingRequest } from "@application/dtos/TieredPricingDTO";
import { InvalidDiscountError, OverlappingTiersError } from "@domain/errors/DomainError";

function createMockRepo(): ITieredPricingRepository {
  return {
    save: vi.fn().mockImplementation((entity) => Promise.resolve(entity)),
    findById: vi.fn().mockResolvedValue(null),
    findByShop: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(undefined),
    countByShop: vi.fn().mockResolvedValue(0),
  };
}

function createMockSync(): IDiscountSyncPort {
  return { syncAllRules: vi.fn().mockResolvedValue(undefined) };
}

function validRequest(): CreateTieredPricingRequest {
  return {
    title: "Buy More Save More",
    appliesTo: "ALL",
    tiers: [
      { minQuantity: 5, maxQuantity: 9, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 },
      { minQuantity: 10, maxQuantity: 19, discountType: "PERCENTAGE", discountValue: 20, sortOrder: 1 },
      { minQuantity: 20, discountType: "PERCENTAGE", discountValue: 30, sortOrder: 2 },
    ],
  };
}

describe("CreateTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let sync: IDiscountSyncPort;
  let useCase: CreateTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    sync = createMockSync();
    useCase = new CreateTieredPricingUseCase(repo, sync);
  });

  it("creates a tiered pricing and returns DTO", async () => {
    const result = await useCase.execute("test.myshopify.com", validRequest());
    expect(result.title).toBe("Buy More Save More");
    expect(result.appliesTo).toBe("ALL");
    expect(result.tiers).toHaveLength(3);
    expect(result.status).toBe("DRAFT");
    expect(result.shop).toBe("test.myshopify.com");
  });

  it("saves entity to repository once", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it("syncs all rules to Shopify after saving", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws InvalidDiscountError on empty title", async () => {
    await expect(
      useCase.execute("test.myshopify.com", { ...validRequest(), title: "   " }),
    ).rejects.toThrow(InvalidDiscountError);
  });

  it("throws on overlapping tiers", async () => {
    const request: CreateTieredPricingRequest = {
      title: "Test",
      appliesTo: "ALL",
      tiers: [
        { minQuantity: 1, maxQuantity: 10, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 },
        { minQuantity: 8, maxQuantity: 20, discountType: "PERCENTAGE", discountValue: 20, sortOrder: 1 },
      ],
    };
    await expect(useCase.execute("test.myshopify.com", request)).rejects.toThrow(OverlappingTiersError);
  });

  it("does not sync if domain validation fails", async () => {
    await expect(useCase.execute("test.myshopify.com", { ...validRequest(), title: "" })).rejects.toThrow();
    expect(sync.syncAllRules).not.toHaveBeenCalled();
  });

  it("handles specific products selection", async () => {
    const request: CreateTieredPricingRequest = {
      title: "Product Specific",
      appliesTo: "PRODUCTS",
      productIds: ["gid://shopify/Product/1", "gid://shopify/Product/2"],
      tiers: [{ minQuantity: 3, discountType: "FIXED_AMOUNT", discountValue: 5, sortOrder: 0 }],
    };
    const result = await useCase.execute("test.myshopify.com", request);
    expect(result.appliesTo).toBe("PRODUCTS");
    expect(result.productIds).toHaveLength(2);
  });
});
