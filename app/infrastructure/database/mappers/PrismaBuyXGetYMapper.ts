import type { BuyXGetY as PrismaBuyXGetY } from "@prisma/client";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus, type StatusValue } from "@domain/value-objects/DiscountStatus";
import { DiscountValue, type DiscountType } from "@domain/value-objects/DiscountValue";
import { ProductSelection, type SelectionType } from "@domain/value-objects/ProductSelection";

export class PrismaBuyXGetYMapper {
  static toDomain(prismaModel: PrismaBuyXGetY): BuyXGetY {
    const discountType: DiscountType =
      prismaModel.discountType === "FREE" ? "PERCENTAGE" : (prismaModel.discountType as DiscountType);
    const discountValue = prismaModel.discountType === "FREE" ? 100 : prismaModel.discountValue;

    return new BuyXGetY({
      id: prismaModel.id,
      shop: prismaModel.shop,
      title: prismaModel.title,
      status: new DiscountStatus(prismaModel.status as StatusValue),
      buySelection: new ProductSelection(
        prismaModel.buyType as SelectionType,
        prismaModel.buyProductIds ? JSON.parse(prismaModel.buyProductIds) : [],
        prismaModel.buyCollectionIds ? JSON.parse(prismaModel.buyCollectionIds) : [],
      ),
      buyQuantity: prismaModel.buyQuantity,
      getSelection: new ProductSelection(
        prismaModel.getType as SelectionType,
        prismaModel.getProductIds ? JSON.parse(prismaModel.getProductIds) : [],
        prismaModel.getCollectionIds ? JSON.parse(prismaModel.getCollectionIds) : [],
      ),
      getQuantity: prismaModel.getQuantity,
      discountValue: new DiscountValue(discountType, discountValue),
      maxUses: prismaModel.maxUses ?? undefined,
      shopifyDiscountId: prismaModel.shopifyDiscountId ?? undefined,
      startsAt: prismaModel.startsAt ?? undefined,
      endsAt: prismaModel.endsAt ?? undefined,
      createdAt: prismaModel.createdAt,
      updatedAt: prismaModel.updatedAt,
    });
  }

  static toPrismaCreate(entity: BuyXGetY) {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      buyType: entity.buySelection.type,
      buyProductIds: JSON.stringify(entity.buySelection.productIds),
      buyCollectionIds: JSON.stringify(entity.buySelection.collectionIds),
      buyQuantity: entity.buyQuantity,
      getType: entity.getSelection.type,
      getProductIds: JSON.stringify(entity.getSelection.productIds),
      getCollectionIds: JSON.stringify(entity.getSelection.collectionIds),
      getQuantity: entity.getQuantity,
      discountType: entity.isFreeGift() ? "FREE" : entity.discountValue.type,
      discountValue: entity.discountValue.value,
      maxUses: entity.maxUses ?? null,
      shopifyDiscountId: entity.shopifyDiscountId ?? null,
      startsAt: entity.startsAt ?? null,
      endsAt: entity.endsAt ?? null,
    };
  }
}
