import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";

export class DeleteTieredPricingUseCase {
  constructor(
    private readonly repository: ITieredPricingRepository,
    private readonly discountSync: IDiscountSyncPort,
  ) {}

  async execute(id: string, shop: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new Error(`Tiered pricing not found: ${id}`);

    await this.repository.delete(id);
    try {
      await this.discountSync.syncAllRules(shop);
    } catch (err) {
      console.error("[DeleteTieredPricing] Sync after delete failed:", err);
    }
  }
}
