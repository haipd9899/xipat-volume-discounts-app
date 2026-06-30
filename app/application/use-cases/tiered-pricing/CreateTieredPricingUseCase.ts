import { randomUUID } from "node:crypto";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { CreateTieredPricingRequest } from "../../dtos/TieredPricingDTO";
import type { TieredPricingDTO } from "../../dtos/TieredPricingDTO";
import { TieredPricingMapper } from "../../mappers/TieredPricingMapper";

export class CreateTieredPricingUseCase {
  constructor(
    private readonly repository: ITieredPricingRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(
    shop: string,
    input: CreateTieredPricingRequest,
  ): Promise<TieredPricingDTO> {
    const now = new Date();

    const entity = new TieredPricing({
      id: randomUUID(),
      shop,
      title: input.title,
      status: DiscountStatus.draft(),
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

    // Validate domain rules
    entity.validate();

    // Save to database
    const saved = await this.repository.save(entity);

    // Sync to Shopify (create automatic discount)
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

    const result = await this.shopifyDiscountAPI.createAutomaticDiscount({
      title: saved.title,
      functionId: process.env.SHOPIFY_DISCOUNT_FUNCTION_ID || "",
      startsAt: saved.startsAt?.toISOString(),
      endsAt: saved.endsAt?.toISOString(),
      metafieldConfig,
    });

    if (result.success) {
      saved.shopifyDiscountId = result.discountId;
      await this.repository.save(saved);
    }

    return TieredPricingMapper.toDTO(saved);
  }
}
