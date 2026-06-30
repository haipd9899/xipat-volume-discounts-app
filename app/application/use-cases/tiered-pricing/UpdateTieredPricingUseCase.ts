import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { UpdateTieredPricingRequest, TieredPricingDTO } from "../../dtos/TieredPricingDTO";
import { TieredPricingMapper } from "../../mappers/TieredPricingMapper";
import { randomUUID } from "node:crypto";

export class UpdateTieredPricingUseCase {
  constructor(
    private readonly repository: ITieredPricingRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(input: UpdateTieredPricingRequest): Promise<TieredPricingDTO> {
    const entity = await this.repository.findById(input.id);
    if (!entity) {
      throw new Error(`Tiered pricing not found: ${input.id}`);
    }

    // Apply updates
    if (input.title !== undefined) entity.title = input.title;
    if (input.appliesTo !== undefined) {
      entity.productSelection = new ProductSelection(
        input.appliesTo,
        input.productIds ?? [],
        input.collectionIds ?? [],
      );
    }
    if (input.tiers !== undefined) {
      entity.tiers = input.tiers.map(
        (tier, index) =>
          new DiscountRule({
            id: randomUUID(),
            quantityRange: new QuantityRange(tier.minQuantity, tier.maxQuantity),
            discountValue: new DiscountValue(tier.discountType, tier.discountValue),
            sortOrder: tier.sortOrder ?? index,
          }),
      );
    }
    if (input.startsAt !== undefined) entity.startsAt = new Date(input.startsAt);
    if (input.endsAt !== undefined) entity.endsAt = new Date(input.endsAt);

    entity.validate();
    entity.updatedAt = new Date();

    const saved = await this.repository.save(entity);

    // Sync to Shopify
    if (saved.shopifyDiscountId) {
      const metafieldConfig = JSON.stringify({
        type: "TIERED",
        tiers: saved.tiers.map((t) => ({
          minQty: t.quantityRange.min,
          maxQty: t.quantityRange.max,
          discountType: t.discountValue.type,
          discountValue: t.discountValue.value,
        })),
        productIds: saved.productSelection.productIds,
        collectionIds: saved.productSelection.collectionIds,
        appliesTo: saved.productSelection.type,
      });

      await this.shopifyDiscountAPI.updateAutomaticDiscount({
        discountId: saved.shopifyDiscountId,
        title: saved.title,
        startsAt: saved.startsAt?.toISOString(),
        endsAt: saved.endsAt?.toISOString(),
        metafieldConfig,
      });
    }

    return TieredPricingMapper.toDTO(saved);
  }
}
