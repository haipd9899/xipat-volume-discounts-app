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
import type { IDiscountSyncPort } from "@application/ports/IDiscountSyncPort";

const now = new Date();

function makeTieredPricing(id = "tp-1"): TieredPricing {
  return new TieredPricing({
    id, shop: "test.myshopify.com", title: "Buy More Save More",
    status: DiscountStatus.draft(),
    productSelection: new ProductSelection("ALL"),
    tiers: [
      new DiscountRule({ id: "t1", quantityRange: new QuantityRange(5, 9), discountValue: new DiscountValue("PERCENTAGE", 10), sortOrder: 0 }),
      new DiscountRule({ id: "t2", quantityRange: new QuantityRange(10), discountValue: new DiscountValue("PERCENTAGE", 20), sortOrder: 1 }),
    ],
    createdAt: now, updatedAt: now,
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

function createMockSync(): IDiscountSyncPort {
  return { syncAllRules: vi.fn().mockResolvedValue(undefined) };
}

describe("UpdateTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let sync: IDiscountSyncPort;
  let useCase: UpdateTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    sync = createMockSync();
    useCase = new UpdateTieredPricingUseCase(repo, sync);
  });

  it("updates title and saves", async () => {
    const result = await useCase.execute({
      id: "tp-1", title: "New Title", appliesTo: "ALL",
      tiers: [{ minQuantity: 5, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 }],
    });
    expect(result.title).toBe("New Title");
    expect(repo.save).toHaveBeenCalled();
  });

  it("syncs all rules after update", async () => {
    await useCase.execute({
      id: "tp-1", title: "Updated", appliesTo: "ALL",
      tiers: [{ minQuantity: 5, discountType: "PERCENTAGE", discountValue: 10, sortOrder: 0 }],
    });
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws when entity not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute({ id: "non-existent" })).rejects.toThrow("not found");
  });
});

describe("DeleteTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let sync: IDiscountSyncPort;
  let useCase: DeleteTieredPricingUseCase;

  beforeEach(() => {
    repo = createMockRepo();
    sync = createMockSync();
    useCase = new DeleteTieredPricingUseCase(repo, sync);
  });

  it("deletes from database and syncs", async () => {
    await useCase.execute("tp-1", "test.myshopify.com");
    expect(repo.delete).toHaveBeenCalledWith("tp-1");
    expect(sync.syncAllRules).toHaveBeenCalledWith("test.myshopify.com");
  });

  it("throws when entity not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    await expect(useCase.execute("non-existent", "test.myshopify.com")).rejects.toThrow("not found");
  });
});

describe("GetTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let useCase: GetTieredPricingUseCase;

  beforeEach(() => { repo = createMockRepo(); useCase = new GetTieredPricingUseCase(repo); });

  it("returns DTO when found", async () => {
    const result = await useCase.execute("tp-1");
    expect(result).not.toBeNull();
    expect(result!.title).toBe("Buy More Save More");
    expect(result!.tiers).toHaveLength(2);
  });

  it("returns null when not found", async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    expect(await useCase.execute("non-existent")).toBeNull();
  });
});

describe("ListTieredPricingUseCase", () => {
  let repo: ITieredPricingRepository;
  let useCase: ListTieredPricingUseCase;

  beforeEach(() => { repo = createMockRepo(); useCase = new ListTieredPricingUseCase(repo); });

  it("returns list of DTOs for shop", async () => {
    const result = await useCase.execute("test.myshopify.com");
    expect(result).toHaveLength(2);
  });

  it("returns empty array when no discounts", async () => {
    vi.mocked(repo.findByShop).mockResolvedValue([]);
    expect(await useCase.execute("empty.myshopify.com")).toHaveLength(0);
  });
});
