import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import type { BundleDiscountDTO } from "../dtos/BundleDiscountDTO";

export class BundleDiscountMapper {
  static toDTO(entity: BundleDiscount): BundleDiscountDTO {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      discountType: entity.discountValue.type,
      discountValue: entity.discountValue.value,
      products: entity.requiredProducts.map((p) => ({
        id: p.id,
        productId: p.productId,
        variantId: p.variantId,
        quantity: p.quantity,
      })),
      shopifyDiscountId: entity.shopifyDiscountId,
      startsAt: entity.startsAt?.toISOString(),
      endsAt: entity.endsAt?.toISOString(),
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  static toDomain(dto: BundleDiscountDTO): BundleDiscount {
    return new BundleDiscount({
      id: dto.id,
      shop: dto.shop,
      title: dto.title,
      status: new DiscountStatus(dto.status as "DRAFT" | "ACTIVE" | "SCHEDULED" | "EXPIRED"),
      discountValue: new DiscountValue(dto.discountType, dto.discountValue),
      requiredProducts: dto.products.map((p) => ({
        id: p.id,
        productId: p.productId,
        variantId: p.variantId,
        quantity: p.quantity,
      })),
      shopifyDiscountId: dto.shopifyDiscountId,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
      endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
