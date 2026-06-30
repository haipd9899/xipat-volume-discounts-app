import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";

export class DeleteTieredPricingUseCase {
  constructor(
    private readonly repository: ITieredPricingRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(id: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) {
      throw new Error(`Tiered pricing not found: ${id}`);
    }

    // Delete from Shopify first
    if (entity.shopifyDiscountId) {
      await this.shopifyDiscountAPI.deleteAutomaticDiscount(
        entity.shopifyDiscountId,
      );
    }

    // Delete from database
    await this.repository.delete(id);
  }
}
