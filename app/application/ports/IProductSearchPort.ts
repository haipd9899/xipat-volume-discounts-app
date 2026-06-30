export interface ProductResult {
  id: string;
  title: string;
  handle: string;
  imageUrl?: string;
  variants: VariantResult[];
}

export interface VariantResult {
  id: string;
  title: string;
  price: string;
  sku?: string;
}

export interface CollectionResult {
  id: string;
  title: string;
  handle: string;
  productsCount: number;
}

export interface IProductSearchPort {
  searchProducts(query: string, limit?: number): Promise<ProductResult[]>;
  searchCollections(query: string, limit?: number): Promise<CollectionResult[]>;
  getProductsByIds(ids: string[]): Promise<ProductResult[]>;
  getCollectionsByIds(ids: string[]): Promise<CollectionResult[]>;
}
