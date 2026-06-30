import { randomUUID } from "node:crypto";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";
import type { CreateBundleDiscountRequest, BundleDiscountDTO } from "../../dtos/BundleDiscountDTO";
import { BundleDiscountMapper } from "../../mappers/BundleDiscountMapper";

export class CreateBundleDiscountUseCase {
  constructor(
    private readonly repository: IBundleDiscountRepository,
    private readonly discountSync: IDiscountSyncPort,
  ) {}

  async execute(shop: string, input: CreateBundleDiscountRequest): Promise<BundleDiscountDTO> {
    const now = new Date();

    const entity = new BundleDiscount({
      id: randomUUID(),
      shop,
      title: input.title,
      status: DiscountStatus.active(),
      discountValue: new DiscountValue(input.discountType, input.discountValue),
      requiredProducts: input.products.map((p) => ({
        id: randomUUID(),
        productId: p.productId,
        variantId: p.variantId,
        quantity: p.quantity,
      })),
      startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
      endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
      createdAt: now,
      updatedAt: now,
    });

    entity.validate();
    const saved = await this.repository.save(entity);
    await this.discountSync.syncAllRules(shop);

    return BundleDiscountMapper.toDTO(saved);
  }
}
