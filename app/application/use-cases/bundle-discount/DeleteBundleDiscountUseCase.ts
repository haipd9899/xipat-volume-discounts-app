import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IShopifyDiscountAPI } from "../../ports/IShopifyDiscountAPI";

export class DeleteBundleDiscountUseCase {
  constructor(
    private readonly repository: IBundleDiscountRepository,
    private readonly shopifyDiscountAPI: IShopifyDiscountAPI,
  ) {}

  async execute(id: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new Error(`Bundle discount not found: ${id}`);

    if (entity.shopifyDiscountId) {
      await this.shopifyDiscountAPI.deleteAutomaticDiscount(entity.shopifyDiscountId);
    }

    await this.repository.delete(id);
  }
}
