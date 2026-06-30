import { randomUUID } from "node:crypto";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";
import type { CreateTieredPricingRequest, TieredPricingDTO } from "../../dtos/TieredPricingDTO";
import { TieredPricingMapper } from "../../mappers/TieredPricingMapper";

export class CreateTieredPricingUseCase {
  constructor(
    private readonly repository: ITieredPricingRepository,
    private readonly discountSync: IDiscountSyncPort,
  ) {}

  async execute(shop: string, input: CreateTieredPricingRequest): Promise<TieredPricingDTO> {
    const now = new Date();

    const entity = new TieredPricing({
      id: randomUUID(),
      shop,
      title: input.title,
      status: DiscountStatus.active(),
      productSelection: new ProductSelection(
        input.appliesTo,
        input.productIds ?? [],
        input.collectionIds ?? [],
      ),
      tiers: input.tiers.map(
        (tier, index) =>
          new DiscountRule({
            id: randomUUID(),
            quantityRange: new QuantityRange(tier.minQuantity, tier.maxQuantity),
            discountValue: new DiscountValue(tier.discountType, tier.discountValue),
            sortOrder: tier.sortOrder ?? index,
          }),
      ),
      startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
      endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
      createdAt: now,
      updatedAt: now,
    });

    entity.validate();
    const saved = await this.repository.save(entity);
    await this.discountSync.syncAllRules(shop);

    return TieredPricingMapper.toDTO(saved);
  }
}
