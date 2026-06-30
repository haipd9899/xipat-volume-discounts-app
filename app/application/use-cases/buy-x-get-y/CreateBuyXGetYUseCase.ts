import { randomUUID } from "node:crypto";
import { BuyXGetY } from "@domain/entities/BuyXGetY";
import { DiscountStatus } from "@domain/value-objects/DiscountStatus";
import { DiscountValue } from "@domain/value-objects/DiscountValue";
import { ProductSelection } from "@domain/value-objects/ProductSelection";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IDiscountSyncPort } from "../../ports/IDiscountSyncPort";
import type { CreateBuyXGetYRequest, BuyXGetYDTO } from "../../dtos/BuyXGetYDTO";
import { BuyXGetYMapper } from "../../mappers/BuyXGetYMapper";

export class CreateBuyXGetYUseCase {
  constructor(
    private readonly repository: IBuyXGetYRepository,
    private readonly discountSync: IDiscountSyncPort,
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
      status: DiscountStatus.active(),
      buySelection: new ProductSelection(input.buyType, input.buyProductIds ?? [], input.buyCollectionIds ?? []),
      buyQuantity: input.buyQuantity,
      getSelection: new ProductSelection(input.getType, input.getProductIds ?? [], input.getCollectionIds ?? []),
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
    await this.discountSync.syncAllRules(shop);

    return BuyXGetYMapper.toDTO(saved);
  }
}
