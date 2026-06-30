import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";
import type {
  TieredPricingDTO,
  TierDTO,
} from "../dtos/TieredPricingDTO";

export class TieredPricingMapper {
  static toDTO(entity: TieredPricing): TieredPricingDTO {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      appliesTo: entity.productSelection.type,
      productIds: entity.productSelection.productIds,
      collectionIds: entity.productSelection.collectionIds,
      tiers: entity.tiers.map(
        (tier): TierDTO => ({
          id: tier.id,
          minQuantity: tier.quantityRange.min,
          maxQuantity: tier.quantityRange.max,
          discountType: tier.discountValue.type,
          discountValue: tier.discountValue.value,
          sortOrder: tier.sortOrder,
        }),
      ),
      shopifyDiscountId: entity.shopifyDiscountId,
      startsAt: entity.startsAt?.toISOString(),
      endsAt: entity.endsAt?.toISOString(),
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  static toDomain(dto: TieredPricingDTO): TieredPricing {
    return new TieredPricing({
      id: dto.id,
      shop: dto.shop,
      title: dto.title,
      status: new DiscountStatus(dto.status as "DRAFT" | "ACTIVE" | "SCHEDULED" | "EXPIRED"),
      productSelection: new ProductSelection(
        dto.appliesTo,
        dto.productIds,
        dto.collectionIds,
      ),
      tiers: dto.tiers.map(
        (tier) =>
          new DiscountRule({
            id: tier.id,
            quantityRange: new QuantityRange(tier.minQuantity, tier.maxQuantity),
            discountValue: new DiscountValue(tier.discountType, tier.discountValue),
            sortOrder: tier.sortOrder,
          }),
      ),
      shopifyDiscountId: dto.shopifyDiscountId,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
      endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
