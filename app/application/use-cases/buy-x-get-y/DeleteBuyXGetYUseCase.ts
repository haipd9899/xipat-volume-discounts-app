import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";

export class DeleteBuyXGetYUseCase {
  constructor(
    private readonly repository: IBuyXGetYRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(id: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new Error(`Buy X Get Y not found: ${id}`);

    if (entity.shopifyDiscountId) {
      await this.shopifyDiscountAPI.deleteAutomaticDiscount(entity.shopifyDiscountId);
    }

    await this.repository.delete(id);
  }
}
