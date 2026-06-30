import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { BuyXGetYDTO } from "../dtos/BuyXGetYDTO";
import type { DiscountType } from "@domain/value-objects/DiscountValue";

export class BuyXGetYMapper {
  static toDTO(entity: BuyXGetY): BuyXGetYDTO {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      buyType: entity.buySelection.type as "PRODUCTS" | "COLLECTIONS",
      buyProductIds: entity.buySelection.productIds,
      buyCollectionIds: entity.buySelection.collectionIds,
      buyQuantity: entity.buyQuantity,
      getType: entity.getSelection.type as "PRODUCTS" | "COLLECTIONS",
      getProductIds: entity.getSelection.productIds,
      getCollectionIds: entity.getSelection.collectionIds,
      getQuantity: entity.getQuantity,
      discountType: entity.discountValue.value === 100 ? "FREE" : "PERCENTAGE",
      discountValue: entity.discountValue.value,
      maxUses: entity.maxUses,
      shopifyDiscountId: entity.shopifyDiscountId,
      startsAt: entity.startsAt?.toISOString(),
      endsAt: entity.endsAt?.toISOString(),
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  static toDomain(dto: BuyXGetYDTO): BuyXGetY {
    const discountType: DiscountType =
      dto.discountType === "FREE" ? "PERCENTAGE" : "PERCENTAGE";
    const discountValue = dto.discountType === "FREE" ? 100 : dto.discountValue;

    return new BuyXGetY({
      id: dto.id,
      shop: dto.shop,
      title: dto.title,
      status: new DiscountStatus(dto.status as "DRAFT" | "ACTIVE" | "SCHEDULED" | "EXPIRED"),
      buySelection: new ProductSelection(
        dto.buyType,
        dto.buyProductIds,
        dto.buyCollectionIds,
      ),
      buyQuantity: dto.buyQuantity,
      getSelection: new ProductSelection(
        dto.getType,
        dto.getProductIds,
        dto.getCollectionIds,
      ),
      getQuantity: dto.getQuantity,
      discountValue: new DiscountValue(discountType, discountValue),
      maxUses: dto.maxUses,
      shopifyDiscountId: dto.shopifyDiscountId,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
      endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
