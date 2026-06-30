import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/CreateBuyXGetYUseCase";
import { UpdateBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/UpdateBuyXGetYUseCase";
import { DeleteBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/DeleteBuyXGetYUseCase";
import { GetBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/GetBuyXGetYUseCase";
import { ListBuyXGetYUseCase } from "@application/use-cases/buy-x-get-y/ListBuyXGetYUseCase";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IShopifyDiscountAPI } from "@application/ports/IShopifyDiscountAPI";
import type { CreateBuyXGetYRequest } from "@application/dtos/BuyXGetYDTO";
import { InvalidDiscountError } from "@domain/errors/DomainError";

const now = new Date();

function makeBxgy(id = "bxgy-1"): BuyXGetY {
  return new BuyXGetY({
    id,
    shop: "test.myshopify.com",
    title: "Buy 2 Get 1 Free",
    status: DiscountStatus.draft(),
    buySelection: new ProductSelection("PRODUCTS", ["gid://shopify/Product/1"]),
    buyQuantity: 2,
    getSelection: new ProductSelection("PRODUCTS", ["gid://shopify/Product/2"]),
    getQuantity: 1,
    discountValue: new DiscountValue("PERCENTAGE", 100),
    shopifyDiscountId: "gid://shopify/DiscountAutomaticApp/789",
    createdAt: now,
    updatedAt: now,
  });
}

function createMockRepo(): IBuyXGetYRepository {
  return {
    save: vi.fn().mockImplementation((entity) => Promise.resolve(entity)),
    findById: vi.fn().mockResolvedValue(makeBxgy()),
    findByShop: vi.fn().mockResolvedValue([makeBxgy("bxgy-1"), makeBxgy("bxgy-2")]),
    delete: vi.fn().mockResolvedValue(undefined),
    countByShop: vi.fn().mockResolvedValue(2),
  };
}

function createMockShopifyAPI(): IShopifyDiscountAPI {
  return {
    createAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/789", success: true, errors: [] }),
    updateAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/789", success: true, errors: [] }),
    deleteAutomaticDiscount: vi.fn().mockResolvedValue({ success: true, errors: [] }),
  };
}

function validRequest(): CreateBuyXGetYRequest {
  return {
    title: "Buy 2 Get 1 Free",
    buyType: "PRODUCTS",
    buyProductIds: ["gid://shopify/Product/1"],
    buyQuantity: 2,
    getType: "PRODUCTS",
    getProductIds: ["gid://shopify/Product/2"],
    getQuantity: 1,
    discountType: "FREE",
    discountValue: 100,
  };
}

describe("CreateBuyXGetYUseCase", () => {
  let repo: IBuyXGetYRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: CreateBuyXGetYUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new CreateBuyXGetYUseCase(repo, shopifyAPI);
  });

  it("creates a BXGY and returns DTO", async () => {
    const result = await useCase.execute("test.myshopify.com", validRequest());
    expect(result.title).toBe("Buy 2 Get 1 Free");
    expect(result.buyQuantity).toBe(2);
    expect(result.getQuantity).toBe(1);
    expect(result.discountType).toBe("FREE");
    expect(result.status).toBe("DRAFT");
  });

  it("saves to repository", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(repo.save).toHaveBeenCalled();
  });

  it("syncs to Shopify", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(shopifyAPI.createAutomaticDiscount).toHaveBeenCalledTimes(1);
  });

  it("throws on empty title", async () => {
    await expect(
      useCase.execute("test.myshopify.com", { ...validRequest(), title: "" }),
    ).rejects.toThrow(InvalidDiscountError);
  });

  it("throws on buyQuantity 0", async () => {
    await expect(
      useCase.execute("test.myshopify.com", { ...validRequest(), buyQuantity: 0 }),
    ).rejects.toThrow("Buy quantity must be at least 1");
  });

  it("throws on getQuantity 0", async () => {
    await expect(
      useCase.execute("test.myshopify.com", { ...validRequest(), getQuantity: 0 }),
    ).rejects.toThrow("Get quantity must be at least 1");
  });

  it("handles percentage discount type", async () => {
    const request: CreateBuyXGetYRequest = {
      ...validRequest(),
      discountType: "PERCENTAGE",
      discountValue: 50,
    };
    const result = await useCase.execute("test.myshopify.com", request);
    expect(result.discountValue).toBe(50);
  });

  it("still saves locally even if Shopify sync fails", async () => {
    vi.mocked(shopifyAPI.createAutomaticDiscount).mockResolvedValue({
      discountId: "",
      success: false,
      errors: ["Shopify error"],
    });

    const result = await useCase.execute("test.myshopify.com", validRequest());
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(result.shopifyDiscountId).toBeUndefined();
  });
});

describe("UpdateBuyXGetYUseCase", () => {
  let repo: IBuyXGetYRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: UpdateBuyXGetYUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new UpdateBuyXGetYUseCase(repo, shopifyAPI);
  });

  it("updates title", async () => {
    const result = await useCase.execute({ id: "bxgy-1", title: "Updated BXGY" });
    expect(result.title).toBe("Updated BXGY");
  });

  it("updates buy quantity", async () => {
    const result = await useCase.execute({ id: "bxgy-1", buyQuantity: 5 });
    expect(result.buyQuantity).toBe(5);
  });

  it("updates discount type to FREE", async () => {
    const result = await useCase.execute({ id: "bxgy-1", discountType: "FREE" });
    expect(result.discountValue).toBe(100);
  });

  it("syncs to Shopify", async () => {
    await useCase.execute({ id: "bxgy-1", title: "Updated" });
    expect(shopifyAPI.updateAutomaticDiscount).toHaveBeenCalled();
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute({ id: "non-existent" })).rejects.toThrow("not found");
  });
});

describe("DeleteBuyXGetYUseCase", () => {
  let repo: IBuyXGetYRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: DeleteBuyXGetYUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new DeleteBuyXGetYUseCase(repo, shopifyAPI);
  });

  it("deletes from Shopify and database", async () => {
    await useCase.execute("bxgy-1");
    expect(shopifyAPI.deleteAutomaticDiscount).toHaveBeenCalledWith("gid://shopify/DiscountAutomaticApp/789");
    expect(repo.delete).toHaveBeenCalledWith("bxgy-1");
  });

  it("skips Shopify delete when no shopifyDiscountId", async () => {
    const entity = makeBxgy();
    entity.shopifyDiscountId = undefined;
    vi.mocked(repo.findById).mockResolvedValue(entity);

    await useCase.execute("bxgy-1");
    expect(shopifyAPI.deleteAutomaticDiscount).not.toHaveBeenCalled();
    expect(repo.delete).toHaveBeenCalled();
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute("non-existent")).rejects.toThrow("not found");
  });
});

describe("GetBuyXGetYUseCase", () => {
  let repo: IBuyXGetYRepository;
  let useCase: GetBuyXGetYUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new GetBuyXGetYUseCase(repo);
  });

  it("returns DTO when found", async () => {
    const result = await useCase.execute("bxgy-1");
    expect(result).not.toBeNull();
    expect(result!.title).toBe("Buy 2 Get 1 Free");
    expect(result!.buyQuantity).toBe(2);
  });

  it("returns null when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    expect(await useCase.execute("non-existent")).toBeNull();
  });
});

describe("ListBuyXGetYUseCase", () => {
  let repo: IBuyXGetYRepository;
  let useCase: ListBuyXGetYUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new ListBuyXGetYUseCase(repo);
  });

  it("returns list of DTOs", async () => {
    const result = await useCase.execute("test.myshopify.com");
    expect(result).toHaveLength(2);
  });

  it("returns empty array when none exist", async () => {
    vi.mocked(repo.findByShop).mockResolvedValue([]);
    expect(await useCase.execute("empty.myshopify.com")).toHaveLength(0);
  });
});
