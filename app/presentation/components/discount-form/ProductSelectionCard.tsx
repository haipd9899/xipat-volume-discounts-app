import {
  Card,
  ChoiceList,
  BlockStack,
  Text,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Button,
  InlineStack,
  Box,
} from "@shopify/polaris";
import { ImageIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useCallback } from "react";

export type AppliesTo = "PRODUCTS" | "COLLECTIONS" | "ALL";

export interface SelectedProduct {
  id: string;
  title: string;
  imageUrl?: string;
}

export interface SelectedCollection {
  id: string;
  title: string;
}

interface ProductSelectionCardProps {
  appliesTo: AppliesTo;
  onAppliesToChange: (value: AppliesTo) => void;
  selectedProducts: SelectedProduct[];
  selectedCollections: SelectedCollection[];
  onProductsChange: (products: SelectedProduct[]) => void;
  onCollectionsChange: (collections: SelectedCollection[]) => void;
  error?: string;
}

export function ProductSelectionCard({
  appliesTo,
  onAppliesToChange,
  selectedProducts,
  selectedCollections,
  onProductsChange,
  onCollectionsChange,
  error,
}: ProductSelectionCardProps) {
  const shopify = useAppBridge();

  const handleBrowseProducts = useCallback(async () => {
    const selected = await shopify.resourcePicker({
      type: "product",
      multiple: true,
      selectionIds: selectedProducts.map((p) => ({ id: p.id })),
      action: "select",
    });

    if (selected) {
      const products: SelectedProduct[] = selected.map((p) => ({
        id: p.id,
        title: p.title,
        imageUrl: p.images?.[0]?.originalSrc,
      }));
      onProductsChange(products);
    }
  }, [shopify, selectedProducts, onProductsChange]);

  const handleBrowseCollections = useCallback(async () => {
    const selected = await shopify.resourcePicker({
      type: "collection",
      multiple: true,
      selectionIds: selectedCollections.map((c) => ({ id: c.id })),
      action: "select",
    });

    if (selected) {
      const collections: SelectedCollection[] = selected.map((c) => ({
        id: c.id,
        title: c.title,
      }));
      onCollectionsChange(collections);
    }
  }, [shopify, selectedCollections, onCollectionsChange]);

  const handleRemoveProduct = useCallback(
    (id: string) => {
      onProductsChange(selectedProducts.filter((p) => p.id !== id));
    },
    [selectedProducts, onProductsChange],
  );

  const handleRemoveCollection = useCallback(
    (id: string) => {
      onCollectionsChange(selectedCollections.filter((c) => c.id !== id));
    },
    [selectedCollections, onCollectionsChange],
  );

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">
          Applies to
        </Text>

        <ChoiceList
          title="Product selection"
          titleHidden
          choices={[
            { label: "All products", value: "ALL" },
            { label: "Specific products", value: "PRODUCTS" },
            { label: "Specific collections", value: "COLLECTIONS" },
          ]}
          selected={[appliesTo]}
          onChange={([value]) => onAppliesToChange(value as AppliesTo)}
        />

        {error && (
          <Text as="p" tone="critical">
            {error}
          </Text>
        )}

        {appliesTo === "PRODUCTS" && (
          <BlockStack gap="300">
            <Button onClick={handleBrowseProducts}>Browse products</Button>
            {selectedProducts.length > 0 ? (
              <ResourceList
                resourceName={{ singular: "product", plural: "products" }}
                items={selectedProducts}
                renderItem={(product) => (
                  <ResourceItem
                    id={product.id}
                    media={
                      <Thumbnail
                        source={product.imageUrl || ImageIcon}
                        alt={product.title}
                        size="small"
                      />
                    }
                    onClick={() => {}}
                    shortcutActions={[
                      {
                        content: "Remove",
                        onAction: () => handleRemoveProduct(product.id),
                      },
                    ]}
                  >
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {product.title}
                    </Text>
                  </ResourceItem>
                )}
              />
            ) : (
              <Box padding="400" background="bg-surface-secondary" borderRadius="200">
                <Text as="p" tone="subdued" alignment="center">
                  No products selected
                </Text>
              </Box>
            )}
          </BlockStack>
        )}

        {appliesTo === "COLLECTIONS" && (
          <BlockStack gap="300">
            <Button onClick={handleBrowseCollections}>Browse collections</Button>
            {selectedCollections.length > 0 ? (
              <ResourceList
                resourceName={{ singular: "collection", plural: "collections" }}
                items={selectedCollections}
                renderItem={(collection) => (
                  <ResourceItem
                    id={collection.id}
                    onClick={() => {}}
                    shortcutActions={[
                      {
                        content: "Remove",
                        onAction: () => handleRemoveCollection(collection.id),
                      },
                    ]}
                  >
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {collection.title}
                    </Text>
                  </ResourceItem>
                )}
              />
            ) : (
              <Box padding="400" background="bg-surface-secondary" borderRadius="200">
                <Text as="p" tone="subdued" alignment="center">
                  No collections selected
                </Text>
              </Box>
            )}
          </BlockStack>
        )}

        {appliesTo === "ALL" && (
          <Box padding="300" background="bg-surface-secondary" borderRadius="200">
            <InlineStack align="center">
              <Text as="p" tone="subdued">
                This discount will apply to all products in your store.
              </Text>
            </InlineStack>
          </Box>
        )}
      </BlockStack>
    </Card>
  );
}
