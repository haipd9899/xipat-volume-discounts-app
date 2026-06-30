export interface IDiscountSyncPort {
  syncAllRules(shop: string): Promise<void>;
}
