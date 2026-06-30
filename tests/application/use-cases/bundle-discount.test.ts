import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateBundleDiscountUseCase } from "@application/use-cases/bundle-discount/CreateBundleDiscountUseCase";
import { UpdateBundleDiscountUseCase } from "@application/use-cases/bundle-discount/UpdateBundleDiscountUseCase";
import { DeleteBundleDiscountUseCase } from "@application/use-cases/bundle-discount/DeleteBundleDiscountUseCase";
import { GetBundleDiscountUseCase } from "@application/use-cases/bundle-discount/GetBundleDiscountUseCase";
import { ListBundleDiscountsUseCase } from "@application/use-cases/bundle-discount/ListBundleDiscountsUseCase";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IShopifyDiscountAPI } from "@application/ports/IShopifyDiscountAPI";
import type { CreateBundleDiscountRequest } from "@application/dtos/BundleDiscountDTO";
import { InvalidDiscountError } from "@domain/errors/DomainError";

const now = new Date();

function makeBundle(id = "b-1"): BundleDiscount {
  return new BundleDiscount({
    id,
    shop: "test.myshopify.com",
    title: "Summer Bundle",
    status: DiscountStatus.draft(),
    discountValue: new DiscountValue("PERCENTAGE", 15),
    requiredProducts: [
      { id: "bp1", productId: "gid://shopify/Product/1", quantity: 1 },
      { id: "bp2", productId: "gid://shopify/Product/2", quantity: 1 },
    ],
    shopifyDiscountId: "gid://shopify/DiscountAutomaticApp/456",
    createdAt: now,
    updatedAt: now,
  });
}

function createMockRepo(): IBundleDiscountRepository {
  return {
    save: vi.fn().mockImplementation((entity) => Promise.resolve(entity)),
    findById: vi.fn().mockResolvedValue(makeBundle()),
    findByShop: vi.fn().mockResolvedValue([makeBundle("b-1"), makeBundle("b-2")]),
    delete: vi.fn().mockResolvedValue(undefined),
    countByShop: vi.fn().mockResolvedValue(2),
  };
}

function createMockShopifyAPI(): IShopifyDiscountAPI {
  return {
    createAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/456", success: true, errors: [] }),
    updateAutomaticDiscount: vi.fn().mockResolvedValue({ discountId: "gid://shopify/DiscountAutomaticApp/456", success: true, errors: [] }),
    deleteAutomaticDiscount: vi.fn().mockResolvedValue({ success: true, errors: [] }),
  };
}

function validRequest(): CreateBundleDiscountRequest {
  return {
    title: "Summer Bundle",
    discountType: "PERCENTAGE",
    discountValue: 15,
    products: [
      { productId: "gid://shopify/Product/1", quantity: 1 },
      { productId: "gid://shopify/Product/2", quantity: 1 },
    ],
  };
}

describe("CreateBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: CreateBundleDiscountUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new CreateBundleDiscountUseCase(repo, shopifyAPI);
  });

  it("creates a bundle discount and returns DTO", async () => {
    const result = await useCase.execute("test.myshopify.com", validRequest());
    expect(result.title).toBe("Summer Bundle");
    expect(result.discountType).toBe("PERCENTAGE");
    expect(result.discountValue).toBe(15);
    expect(result.products).toHaveLength(2);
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
    const request = { ...validRequest(), title: "   " };
    await expect(useCase.execute("test.myshopify.com", request)).rejects.toThrow(InvalidDiscountError);
  });

  it("throws when fewer than 2 products", async () => {
    const request = {
      ...validRequest(),
      products: [{ productId: "gid://shopify/Product/1", quantity: 1 }],
    };
    await expect(useCase.execute("test.myshopify.com", request)).rejects.toThrow("at least 2 products");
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

describe("UpdateBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: UpdateBundleDiscountUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new UpdateBundleDiscountUseCase(repo, shopifyAPI);
  });

  it("updates title", async () => {
    const result = await useCase.execute({ id: "b-1", title: "New Title" });
    expect(result.title).toBe("New Title");
  });

  it("updates discount value", async () => {
    const result = await useCase.execute({ id: "b-1", discountType: "FIXED_AMOUNT", discountValue: 10 });
    expect(result.discountType).toBe("FIXED_AMOUNT");
    expect(result.discountValue).toBe(10);
  });

  it("syncs to Shopify", async () => {
    await useCase.execute({ id: "b-1", title: "Updated" });
    expect(shopifyAPI.updateAutomaticDiscount).toHaveBeenCalled();
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute({ id: "non-existent" })).rejects.toThrow("not found");
  });
});

describe("DeleteBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let shopifyAPI: IShopifyDiscountAPI;
  let useCase: DeleteBundleDiscountUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    shopifyAPI = createMockShopifyAPI();
    useCase = new DeleteBundleDiscountUseCase(repo, shopifyAPI);
  });

  it("deletes from Shopify and database", async () => {
    await useCase.execute("b-1");
    expect(shopifyAPI.deleteAutomaticDiscount).toHaveBeenCalledWith("gid://shopify/DiscountAutomaticApp/456");
    expect(repo.delete).toHaveBeenCalledWith("b-1");
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute("non-existent")).rejects.toThrow("not found");
  });
});

describe("GetBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let useCase: GetBundleDiscountUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new GetBundleDiscountUseCase(repo);
  });

  it("returns DTO when found", async () => {
    const result = await useCase.execute("b-1");
    expect(result).not.toBeNull();
    expect(result!.title).toBe("Summer Bundle");
  });

  it("returns null when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    expect(await useCase.execute("non-existent")).toBeNull();
  });
});

describe("ListBundleDiscountsUseCase", () => {
  let repo: IBundleDiscountRepository;
  let useCase: ListBundleDiscountsUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new ListBundleDiscountsUseCase(repo);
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
