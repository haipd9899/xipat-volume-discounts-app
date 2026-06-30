import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";

export class DeleteBundleDiscountUseCase {
  constructor(
    private readonly repository: IBundleDiscountRepository,
    private readonly discountSync: IDiscountSyncPort,
  ) {}

  async execute(id: string, shop: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new Error(`Bundle discount not found: ${id}`);

    await this.repository.delete(id);
    try {
      await this.discountSync.syncAllRules(shop);
    } catch (err) {
      console.error("[DeleteBundleDiscount] Sync after delete failed:", err);
    }
  }
}
