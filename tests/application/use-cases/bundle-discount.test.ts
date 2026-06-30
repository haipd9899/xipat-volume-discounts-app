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
import type { IDiscountSyncPort } from "@application/ports/IDiscountSyncPort";
import type { CreateBundleDiscountRequest } from "@application/dtos/BundleDiscountDTO";
import { InvalidDiscountError } from "@domain/errors/DomainError";

const now = new Date();

function makeBundle(id = "b-1"): BundleDiscount {
  return new BundleDiscount({
    id, shop: "test.myshopify.com", title: "Summer Bundle",
    status: DiscountStatus.draft(),
    discountValue: new DiscountValue("PERCENTAGE", 15),
    requiredProducts: [
      { id: "bp1", productId: "gid://shopify/Product/1", quantity: 1 },
      { id: "bp2", productId: "gid://shopify/Product/2", quantity: 1 },
    ],
    createdAt: now, updatedAt: now,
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

function createMockSync(): IDiscountSyncPort {
  return { syncAllRules: vi.fn().mockResolvedValue(undefined) };
}

function validRequest(): CreateBundleDiscountRequest {
  return {
    title: "Summer Bundle", discountType: "PERCENTAGE", discountValue: 15,
    products: [
      { productId: "gid://shopify/Product/1", quantity: 1 },
      { productId: "gid://shopify/Product/2", quantity: 1 },
    ],
  };
}

describe("CreateBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let sync: IDiscountSyncPort;
  let useCase: CreateBundleDiscountUseCase;

  beforeEach(() => { repo = createMockRepo(); sync = createMockSync(); useCase = new CreateBundleDiscountUseCase(repo, sync); });

  it("creates a bundle discount and returns DTO", async () => {
    const result = await useCase.execute("test.myshopify.com", validRequest());
    expect(result.title).toBe("Summer Bundle");
    expect(result.products).toHaveLength(2);
    expect(result.status).toBe("DRAFT");
  });

  it("saves to repository once", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it("syncs all rules after create", async () => {
    await useCase.execute("test.myshopify.com", validRequest());
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws on empty title", async () => {
    await expect(useCase.execute("test.myshopify.com", { ...validRequest(), title: "   " })).rejects.toThrow(InvalidDiscountError);
  });

  it("throws when fewer than 2 products", async () => {
    const req = { ...validRequest(), products: [{ productId: "gid://shopify/Product/1", quantity: 1 }] };
    await expect(useCase.execute("test.myshopify.com", req)).rejects.toThrow("at least 2 products");
  });

  it("does not sync if validation fails", async () => {
    await expect(useCase.execute("test.myshopify.com", { ...validRequest(), title: "" })).rejects.toThrow();
    expect(sync.syncAllRules).not.toHaveBeenCalled();
  });
});

describe("UpdateBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let sync: IDiscountSyncPort;
  let useCase: UpdateBundleDiscountUseCase;

  beforeEach(() => { repo = createMockRepo(); sync = createMockSync(); useCase = new UpdateBundleDiscountUseCase(repo, sync); });

  it("updates title", async () => {
    expect((await useCase.execute({ id: "b-1", title: "New Title" })).title).toBe("New Title");
  });

  it("syncs all rules after update", async () => {
    await useCase.execute({ id: "b-1", title: "Updated" });
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute({ id: "non-existent" })).rejects.toThrow("not found");
  });
});

describe("DeleteBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let sync: IDiscountSyncPort;
  let useCase: DeleteBundleDiscountUseCase;

  beforeEach(() => { repo = createMockRepo(); sync = createMockSync(); useCase = new DeleteBundleDiscountUseCase(repo, sync); });

  it("deletes from database and syncs", async () => {
    await useCase.execute("b-1", "test.myshopify.com");
    expect(repo.delete).toHaveBeenCalledWith("b-1");
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute("non-existent", "test.myshopify.com")).rejects.toThrow("not found");
  });
});

describe("GetBundleDiscountUseCase", () => {
  let repo: IBundleDiscountRepository;
  let useCase: GetBundleDiscountUseCase;

  beforeEach(() => { repo = createMockRepo(); useCase = new GetBundleDiscountUseCase(repo); });

  it("returns DTO when found", async () => {
    const result = await useCase.execute("b-1");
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

  beforeEach(() => { repo = createMockRepo(); useCase = new ListBundleDiscountsUseCase(repo); });

  it("returns list of DTOs", async () => { expect(await useCase.execute("test.myshopify.com")).toHaveLength(2); });
  it("returns empty array when none", async () => {
    vi.mocked(repo.findByShop).mockResolvedValue([]);
    expect(await useCase.execute("empty.myshopify.com")).toHaveLength(0);
  });
});
