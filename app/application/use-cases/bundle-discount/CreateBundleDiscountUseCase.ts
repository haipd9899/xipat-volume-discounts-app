import { randomUUID } from "node:crypto";
import { BundleDiscount } from "@domain/entities/BundleDiscount";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { CreateBundleDiscountRequest, BundleDiscountDTO } from "../../dtos/BundleDiscountDTO";
import { BundleDiscountMapper } from "../../mappers/BundleDiscountMapper";

export class CreateBundleDiscountUseCase {
  constructor(
    private readonly repository: IBundleDiscountRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(
    shop: string,
    input: CreateBundleDiscountRequest,
  ): Promise<BundleDiscountDTO> {
    const now = new Date();

    const entity = new BundleDiscount({
      id: randomUUID(),
      shop,
      title: input.title,
      status: DiscountStatus.draft(),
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

    const metafieldConfig = JSON.stringify({
      type: "BUNDLE",
      products: saved.requiredProducts.map((p) => ({
        productId: p.productId,
        variantId: p.variantId,
        quantity: p.quantity,
      })),
      discountType: saved.discountValue.type,
      discountValue: saved.discountValue.value,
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

    return BundleDiscountMapper.toDTO(saved);
  }
}
