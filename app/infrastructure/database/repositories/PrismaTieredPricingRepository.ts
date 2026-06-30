import type { PrismaClient } from "@prisma/client";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import { TieredPricing } from "@domain/entities/TieredPricing";
import { PrismaTieredPricingMapper } from "../mappers/PrismaTieredPricingMapper";

export class PrismaTieredPricingRepository implements ITieredPricingRepository {
  constructor(
    private readonly db: PrismaClient,
    private readonly shop: string,
  ) {}

  async save(entity: TieredPricing): Promise<TieredPricing> {
    const existing = await this.db.tieredPricing.findFirst({
      where: { id: entity.id, shop: this.shop },
    });

    if (existing) {
      // Update: delete existing tiers and recreate
      await this.db.tier.deleteMany({ where: { tieredPricingId: entity.id } });

      const updated = await this.db.tieredPricing.update({
        where: { id: entity.id },
        data: {
          title: entity.title,
          status: entity.status.value,
          appliesTo: entity.productSelection.type,
          productIds: JSON.stringify(entity.productSelection.productIds),
          collectionIds: JSON.stringify(entity.productSelection.collectionIds),
          shopifyDiscountId: entity.shopifyDiscountId ?? null,
          startsAt: entity.startsAt ?? null,
          endsAt: entity.endsAt ?? null,
          tiers: {
            create: entity.tiers.map((tier) => ({
              id: tier.id,
              minQuantity: tier.quantityRange.min,
              maxQuantity: tier.quantityRange.max ?? null,
              discountType: tier.discountValue.type,
              discountValue: tier.discountValue.value,
              sortOrder: tier.sortOrder,
            })),
          },
        },
        include: { tiers: true },
      });

      return PrismaTieredPricingMapper.toDomain(updated);
    }

    // Create new
    const data = PrismaTieredPricingMapper.toPrismaCreate(entity);
    const created = await this.db.tieredPricing.create({
      data,
      include: { tiers: true },
    });

    return PrismaTieredPricingMapper.toDomain(created);
  }

  async findById(id: string): Promise<TieredPricing | null> {
    const record = await this.db.tieredPricing.findFirst({
      where: { id, shop: this.shop },
      include: { tiers: { orderBy: { sortOrder: "asc" } } },
    });

    if (!record) return null;
    return PrismaTieredPricingMapper.toDomain(record);
  }

  async findByShop(shop: string): Promise<TieredPricing[]> {
    const records = await this.db.tieredPricing.findMany({
      where: { shop },
      include: { tiers: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "desc" },
    });

    return records.map(PrismaTieredPricingMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    const record = await this.db.tieredPricing.findFirst({
      where: { id, shop: this.shop },
    });
    if (!record) return;
    await this.db.tieredPricing.delete({ where: { id } });
  }

  async countByShop(shop: string): Promise<number> {
    return this.db.tieredPricing.count({
      where: { shop, status: "ACTIVE" },
    });
  }
}
