import type { TieredPricing as PrismaTieredPricing, Tier as PrismaTier } from "@prisma/client";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { DiscountRule } from "@domain/entities/DiscountRule";
import { DiscountStatus, type StatusValue } from "@domain/value-objects/DiscountStatus";
import { DiscountValue, type DiscountType } from "@domain/value-objects/DiscountValue";
import { ProductSelection, type SelectionType } from "@domain/value-objects/ProductSelection";
import { QuantityRange } from "@domain/value-objects/QuantityRange";

type PrismaTieredPricingWithTiers = PrismaTieredPricing & { tiers: PrismaTier[] };

export class PrismaTieredPricingMapper {
  static toDomain(prismaModel: PrismaTieredPricingWithTiers): TieredPricing {
    return new TieredPricing({
      id: prismaModel.id,
      shop: prismaModel.shop,
      title: prismaModel.title,
      status: new DiscountStatus(prismaModel.status as StatusValue),
      productSelection: new ProductSelection(
        prismaModel.appliesTo as SelectionType,
        prismaModel.productIds ? JSON.parse(prismaModel.productIds) : [],
        prismaModel.collectionIds ? JSON.parse(prismaModel.collectionIds) : [],
      ),
      tiers: prismaModel.tiers.map(
        (tier) =>
          new DiscountRule({
            id: tier.id,
            quantityRange: new QuantityRange(
              tier.minQuantity,
              tier.maxQuantity ?? undefined,
            ),
            discountValue: new DiscountValue(
              tier.discountType as DiscountType,
              tier.discountValue,
            ),
            sortOrder: tier.sortOrder,
          }),
      ),
      shopifyDiscountId: prismaModel.shopifyDiscountId ?? undefined,
      startsAt: prismaModel.startsAt ?? undefined,
      endsAt: prismaModel.endsAt ?? undefined,
      createdAt: prismaModel.createdAt,
      updatedAt: prismaModel.updatedAt,
    });
  }

  static toPrismaCreate(entity: TieredPricing) {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      appliesTo: entity.productSelection.type,
      productIds: JSON.stringify(entity.productSelection.productIds),
      collectionIds: JSON.stringify(entity.productSelection.collectionIds),
      shopifyDiscountId: entity.shopifyDiscountId ?? null,
      startsAt: entity.startsAt ?? null,
      endsAt: entity.endsAt ?? null,
      tiers: {
        create: entity.tiers.map((tier) => ({
          id: tier.id,
          minQuantity: tier.quantityRange.min,
          maxQuantity: tier.quantityRange.max ?? null,
          discountType: tier.discountValue.type,
          discountValue: tier.discountValue.value,
          sortOrder: tier.sortOrder,
        })),
      },
    };
  }
}
