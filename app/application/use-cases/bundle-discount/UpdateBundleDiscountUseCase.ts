import { randomUUID } from "node:crypto";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { UpdateBundleDiscountRequest, BundleDiscountDTO } from "../../dtos/BundleDiscountDTO";
import { BundleDiscountMapper } from "../../mappers/BundleDiscountMapper";

export class UpdateBundleDiscountUseCase {
  constructor(
    private readonly repository: IBundleDiscountRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(input: UpdateBundleDiscountRequest): Promise<BundleDiscountDTO> {
    const entity = await this.repository.findById(input.id);
    if (!entity) throw new Error(`Bundle discount not found: ${input.id}`);

    if (input.title !== undefined) entity.title = input.title;
    if (input.discountType !== undefined && input.discountValue !== undefined) {
      entity.discountValue = new DiscountValue(input.discountType, input.discountValue);
    }
    if (input.products !== undefined) {
      entity.requiredProducts = input.products.map((p) => ({
        id: randomUUID(),
        productId: p.productId,
        variantId: p.variantId,
        quantity: p.quantity,
      }));
    }
    if (input.startsAt !== undefined) entity.startsAt = new Date(input.startsAt);
    if (input.endsAt !== undefined) entity.endsAt = new Date(input.endsAt);

    entity.validate();
    entity.updatedAt = new Date();

    const saved = await this.repository.save(entity);

    if (saved.shopifyDiscountId) {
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

      await this.shopifyDiscountAPI.updateAutomaticDiscount({
        discountId: saved.shopifyDiscountId,
        title: saved.title,
        startsAt: saved.startsAt?.toISOString(),
        endsAt: saved.endsAt?.toISOString(),
        metafieldConfig,
      });
    }

    return BundleDiscountMapper.toDTO(saved);
  }
}
