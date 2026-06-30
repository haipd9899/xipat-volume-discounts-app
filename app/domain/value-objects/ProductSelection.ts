export type SelectionType = "PRODUCTS" | "COLLECTIONS" | "ALL";

export class ProductSelection {
  constructor(
    public readonly type: SelectionType,
    public readonly productIds: string[] = [],
    public readonly collectionIds: string[] = [],
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.type === "PRODUCTS" && this.productIds.length === 0) {
      throw new Error("PRODUCTS selection must have at least one product");
    }
    if (this.type === "COLLECTIONS" && this.collectionIds.length === 0) {
      throw new Error(
        "COLLECTIONS selection must have at least one collection",
      );
    }
  }

  containsProduct(productId: string): boolean {
    if (this.type === "ALL") return true;
    if (this.type === "PRODUCTS") return this.productIds.includes(productId);
    // For COLLECTIONS, we can't check here (requires external lookup)
    return false;
  }

  equals(other: ProductSelection): boolean {
    return (
      this.type === other.type &&
      JSON.stringify(this.productIds.sort()) ===
        JSON.stringify(other.productIds.sort()) &&
      JSON.stringify(this.collectionIds.sort()) ===
        JSON.stringify(other.collectionIds.sort())
    );
  }
}
