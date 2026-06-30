import {
  BlockStack,
  Button,
  Card,
  FormLayout,
  TextField,
  Text,
  InlineStack,
  Box,
  ResourceList,
  ResourceItem,
  Thumbnail,
} from "@shopify/polaris";
import { DeleteIcon, ImageIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useCallback } from "react";

export interface BundleProductFormData {
  productId: string;
  title: string;
  imageUrl?: string;
  quantity: string;
}

interface BundleProductEditorProps {
  products: BundleProductFormData[];
  onChange: (products: BundleProductFormData[]) => void;
}

export function BundleProductEditor({ products, onChange }: BundleProductEditorProps) {
  const shopify = useAppBridge();

  const handleAddProducts = useCallback(async () => {
    const selected = await shopify.resourcePicker({
      type: "product",
      multiple: true,
      selectionIds: products.map((p) => ({ id: p.productId })),
      action: "select",
    });

    if (selected) {
      const existingMap = new Map(products.map((p) => [p.productId, p]));
      const updated: BundleProductFormData[] = selected.map((p) => ({
        productId: p.id,
        title: p.title,
        imageUrl: p.images?.[0]?.originalSrc,
        quantity: existingMap.get(p.id)?.quantity ?? "1",
      }));
      onChange(updated);
    }
  }, [shopify, products, onChange]);

  const handleQuantityChange = useCallback(
    (index: number, value: string) => {
      const updated = products.map((p, i) =>
        i === index ? { ...p, quantity: value } : p,
      );
      onChange(updated);
    },
    [products, onChange],
  );

  const handleRemove = useCallback(
    (index: number) => {
      onChange(products.filter((_, i) => i !== index));
    },
    [products, onChange],
  );

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingMd">
            Bundle Products
          </Text>
          <Button onClick={handleAddProducts}>Browse products</Button>
        </InlineStack>

        {products.length === 0 && (
          <Box padding="400" background="bg-surface-secondary" borderRadius="200">
            <Text as="p" tone="subdued" alignment="center">
              Add at least 2 products to create a bundle.
            </Text>
          </Box>
        )}

        {products.length > 0 && (
          <ResourceList
            resourceName={{ singular: "product", plural: "products" }}
            items={products.map((p, i) => ({ ...p, index: i }))}
            renderItem={(item) => (
              <ResourceItem
                id={item.productId}
                media={
                  <Thumbnail
                    source={item.imageUrl || ImageIcon}
                    alt={item.title}
                    size="small"
                  />
                }
                onClick={() => {}}
              >
                <InlineStack align="space-between" blockAlign="center" gap="300">
                  <Text as="span" variant="bodyMd" fontWeight="semibold">
                    {item.title}
                  </Text>
                  <InlineStack gap="200" blockAlign="center">
                    <div style={{ width: "80px" }}>
                      <TextField
                        label="Qty"
                        labelHidden
                        type="number"
                        value={item.quantity}
                        onChange={(v) => handleQuantityChange(item.index, v)}
                        min={1}
                        autoComplete="off"
                      />
                    </div>
                    <Button
                      icon={DeleteIcon}
                      variant="plain"
                      tone="critical"
                      onClick={() => handleRemove(item.index)}
                      accessibilityLabel={`Remove ${item.title}`}
                    />
                  </InlineStack>
                </InlineStack>
              </ResourceItem>
            )}
          />
        )}

        {products.length > 0 && products.length < 2 && (
          <Text as="p" tone="critical">
            A bundle requires at least 2 products.
          </Text>
        )}
      </BlockStack>
    </Card>
  );
}
