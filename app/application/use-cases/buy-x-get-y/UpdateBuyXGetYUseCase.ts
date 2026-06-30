import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { UpdateBuyXGetYRequest, BuyXGetYDTO } from "../../dtos/BuyXGetYDTO";
import { BuyXGetYMapper } from "../../mappers/BuyXGetYMapper";

export class UpdateBuyXGetYUseCase {
  constructor(
    private readonly repository: IBuyXGetYRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(input: UpdateBuyXGetYRequest): Promise<BuyXGetYDTO> {
    const entity = await this.repository.findById(input.id);
    if (!entity) throw new Error(`Buy X Get Y not found: ${input.id}`);

    if (input.title !== undefined) entity.title = input.title;
    if (input.buyType !== undefined) {
      entity.buySelection = new ProductSelection(
        input.buyType,
        input.buyProductIds ?? entity.buySelection.productIds,
        input.buyCollectionIds ?? entity.buySelection.collectionIds,
      );
    }
    if (input.buyQuantity !== undefined) entity.buyQuantity = input.buyQuantity;
    if (input.getType !== undefined) {
      entity.getSelection = new ProductSelection(
        input.getType,
        input.getProductIds ?? entity.getSelection.productIds,
        input.getCollectionIds ?? entity.getSelection.collectionIds,
      );
    }
    if (input.getQuantity !== undefined) entity.getQuantity = input.getQuantity;
    if (input.discountType !== undefined) {
      const value = input.discountType === "FREE" ? 100 : (input.discountValue ?? entity.discountValue.value);
      entity.discountValue = new DiscountValue("PERCENTAGE", value);
    }
    if (input.maxUses !== undefined) entity.maxUses = input.maxUses;
    if (input.startsAt !== undefined) entity.startsAt = new Date(input.startsAt);
    if (input.endsAt !== undefined) entity.endsAt = new Date(input.endsAt);

    entity.validate();
    entity.updatedAt = new Date();

    const saved = await this.repository.save(entity);

    if (saved.shopifyDiscountId) {
      const metafieldConfig = JSON.stringify({
        type: "BUY_X_GET_Y",
        buyProductIds: saved.buySelection.productIds,
        buyCollectionIds: saved.buySelection.collectionIds,
        buyType: saved.buySelection.type,
        buyQuantity: saved.buyQuantity,
        getProductIds: saved.getSelection.productIds,
        getCollectionIds: saved.getSelection.collectionIds,
        getType: saved.getSelection.type,
        getQuantity: saved.getQuantity,
        discountType: saved.discountValue.type,
        discountValue: saved.discountValue.value,
        maxUses: saved.maxUses,
      });

      await this.shopifyDiscountAPI.updateAutomaticDiscount({
        discountId: saved.shopifyDiscountId,
        title: saved.title,
        startsAt: saved.startsAt?.toISOString(),
        endsAt: saved.endsAt?.toISOString(),
        metafieldConfig,
      });
    }

    return BuyXGetYMapper.toDTO(saved);
  }
}
