import type { BundleDiscount as PrismaBundleDiscount, BundleProduct as PrismaBundleProduct } from "@prisma/client";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { DiscountStatus, type StatusValue } from "@domain/value-objects/DiscountStatus";
import { DiscountValue, type DiscountType } from "@domain/value-objects/DiscountValue";

type PrismaBundleDiscountWithProducts = PrismaBundleDiscount & { bundleProducts: PrismaBundleProduct[] };

export class PrismaBundleDiscountMapper {
  static toDomain(prismaModel: PrismaBundleDiscountWithProducts): BundleDiscount {
    return new BundleDiscount({
      id: prismaModel.id,
      shop: prismaModel.shop,
      title: prismaModel.title,
      status: new DiscountStatus(prismaModel.status as StatusValue),
      discountValue: new DiscountValue(
        prismaModel.discountType as DiscountType,
        prismaModel.discountValue,
      ),
      requiredProducts: prismaModel.bundleProducts.map((p) => ({
        id: p.id,
        productId: p.productId,
        variantId: p.variantId ?? undefined,
        quantity: p.quantity,
      })),
      shopifyDiscountId: prismaModel.shopifyDiscountId ?? undefined,
      startsAt: prismaModel.startsAt ?? undefined,
      endsAt: prismaModel.endsAt ?? undefined,
      createdAt: prismaModel.createdAt,
      updatedAt: prismaModel.updatedAt,
    });
  }

  static toPrismaCreate(entity: BundleDiscount) {
    return {
      id: entity.id,
      shop: entity.shop,
      title: entity.title,
      status: entity.status.value,
      discountType: entity.discountValue.type,
      discountValue: entity.discountValue.value,
      shopifyDiscountId: entity.shopifyDiscountId ?? null,
      startsAt: entity.startsAt ?? null,
      endsAt: entity.endsAt ?? null,
      bundleProducts: {
        create: entity.requiredProducts.map((p) => ({
          id: p.id,
          productId: p.productId,
          variantId: p.variantId ?? null,
          quantity: p.quantity,
        })),
      },
    };
  }
}
