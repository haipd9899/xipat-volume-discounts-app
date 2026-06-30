import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateTieredPricingUseCase } from "@application/use-cases/tiered-pricing/CreateTieredPricingUseCase";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IShopifyDiscountAPI } from "@application/ports/IShopifyDiscountAPI";
import type { CreateTieredPricingRequest } from "@application/dtos/TieredPricingDTO";
import {
  InvalidDiscountError,
  OverlappingTiersError,
} from "@domain/errors/DomainError";

// --- Mocks ---

function createMockRepo(): ITieredPricingRepository {
  return {
    save: vi.fn().mockImplementation((entity) => Promise.resolve(entity)),
    findById: vi.fn().mockResolvedValue(null),
    findByShop: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(undefined),
    countByShop: vi.fn().mockResolvedValue(0),
  };
}

function createMockShopifyAPI(): IShopifyDiscountAPI {
  return {
    createAutomaticDiscount: vi.fn().mockResolvedValue({
      discountId: "gid://shopify/DiscountAutomaticApp/123",
      success: true,
      errors: [],
    }),
    updateAutomaticDiscount: vi.fn().mockResolvedValue({
      discountId: "gid://shopify/DiscountAutomaticApp/123",
      success: true,
      errors: [],
    }),
    deleteAutomaticDiscount: vi.fn().mockResolvedValue({
      success: true,
      errors: [],
    }),
  };
}

function validRequest(): CreateTieredPricingRequest {
  return {
    title: "Buy More Save More",
    appliesTo: "ALL",
    tiers: [
      {
        minQuantity: 5,
        maxQuantity: 9,
        discountType: "PERCENTAGE",
        discountValue: 10,
        sortOrder: 0,
      },
      {
        minQuantity: 10,
        maxQuantity: 19,
        discountType: "PERCENTAGE",
        discountValue: 20,
        sortOrder: 1,
      },
      {
        minQuantity: 20,
        discountType: "PERCENTAGE",
        discountValue: 30,
        sortOrder: 2,
      },
    ],
  };
}

// --- Tests ---

describe("CreateTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: CreateTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new CreateTieredPricingUseCase(repo, shopifyAPI);
  });

  it("creates a tiered pricing and returns DTO", async () => {
    const result = await useCase.execute("test.myshopify.com", validRequest());

    expect(result.title).toBe("Buy More Save More");
    expect(result.appliesTo).toBe("ALL");
    expect(result.tiers).toHaveLength(3);
    expect(result.status).toBe("DRAFT");
    expect(result.shop).toBe("test.myshopify.com");
  });

  it("saves entity to repository", async () => {
    await useCase.execute("test.myshopify.com", validRequest());

    expect(repo.save).toHaveBeenCalledTimes(2); // once to save, once to update shopifyDiscountId
  });

  it("syncs to Shopify after saving", async () => {
    await useCase.execute("test.myshopify.com", validRequest());

    expect(shopifyAPI.createAutomaticDiscount).toHaveBeenCalledTimes(1);
    const call = vi.mocked(shopifyAPI.createAutomaticDiscount).mock.calls[0][0];
    expect(call.title).toBe("Buy More Save More");
  });

  it("throws InvalidDiscountError on empty title", async () => {
    const request = { ...validRequest(), title: "   " };

    await expect(
      useCase.execute("test.myshopify.com", request),
    ).rejects.toThrow(InvalidDiscountError);
  });

  it("throws on overlapping tiers", async () => {
    const request: CreateTieredPricingRequest = {
      title: "Test",
      appliesTo: "ALL",
      tiers: [
        {
          minQuantity: 1,
          maxQuantity: 10,
          discountType: "PERCENTAGE",
          discountValue: 10,
          sortOrder: 0,
        },
        {
          minQuantity: 8,
          maxQuantity: 20,
          discountType: "PERCENTAGE",
          discountValue: 20,
          sortOrder: 1,
        },
      ],
    };

    await expect(
      useCase.execute("test.myshopify.com", request),
    ).rejects.toThrow(OverlappingTiersError);
  });

  it("does not call Shopify if domain validation fails", async () => {
    const request = { ...validRequest(), title: "" };

    await expect(
      useCase.execute("test.myshopify.com", request),
    ).rejects.toThrow();
    expect(shopifyAPI.createAutomaticDiscount).not.toHaveBeenCalled();
  });

  it("still saves locally even if Shopify sync fails", async () => {
    vi.mocked(shopifyAPI.createAutomaticDiscount).mockResolvedValue({
      discountId: "",
      success: false,
      errors: ["Shopify error"],
    });

    const result = await useCase.execute("test.myshopify.com", validRequest());

    expect(repo.save).toHaveBeenCalledTimes(1); // only initial save, no second save for shopifyDiscountId
    expect(result.shopifyDiscountId).toBeUndefined();
  });

  it("handles specific products selection", async () => {
    const request: CreateTieredPricingRequest = {
      title: "Product Specific",
      appliesTo: "PRODUCTS",
      productIds: ["gid://shopify/Product/1", "gid://shopify/Product/2"],
      tiers: [
        {
          minQuantity: 3,
          discountType: "FIXED_AMOUNT",
          discountValue: 5,
          sortOrder: 0,
        },
      ],
    };

    const result = await useCase.execute("test.myshopify.com", request);
    expect(result.appliesTo).toBe("PRODUCTS");
    expect(result.productIds).toHaveLength(2);
  });
});
