import { randomUUID } from "node:crypto";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";
import type { CreateBuyXGetYRequest, BuyXGetYDTO } from "../../dtos/BuyXGetYDTO";
import { BuyXGetYMapper } from "../../mappers/BuyXGetYMapper";

export class CreateBuyXGetYUseCase {
  constructor(
    private readonly repository: IBuyXGetYRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(shop: string, input: CreateBuyXGetYRequest): Promise<BuyXGetYDTO> {
    const now = new Date();
    const discountValue = input.discountType === "FREE"
      ? new DiscountValue("PERCENTAGE", 100)
      : new DiscountValue("PERCENTAGE", input.discountValue);

    const entity = new BuyXGetY({
      id: randomUUID(),
      shop,
      title: input.title,
      status: DiscountStatus.draft(),
      buySelection: new ProductSelection(
        input.buyType,
        input.buyProductIds ?? [],
        input.buyCollectionIds ?? [],
      ),
      buyQuantity: input.buyQuantity,
      getSelection: new ProductSelection(
        input.getType,
        input.getProductIds ?? [],
        input.getCollectionIds ?? [],
      ),
      getQuantity: input.getQuantity,
      discountValue,
      maxUses: input.maxUses,
      startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
      endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
      createdAt: now,
      updatedAt: now,
    });

    entity.validate();

    const saved = await this.repository.save(entity);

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

    return BuyXGetYMapper.toDTO(saved);
  }
}
