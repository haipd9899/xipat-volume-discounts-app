import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";

export class DeleteBuyXGetYUseCase {
  constructor(
    private readonly repository: IBuyXGetYRepository,
    private readonly discountSync: IDiscountSyncPort,
  ) {}

  async execute(id: string, shop: string): Promise<void> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new Error(`Buy X Get Y not found: ${id}`);

    await this.repository.delete(id);
    try {
      await this.discountSync.syncAllRules(shop);
    } catch (err) {
      console.error("[DeleteBuyXGetY] Sync after delete failed:", err);
    }
  }
}
