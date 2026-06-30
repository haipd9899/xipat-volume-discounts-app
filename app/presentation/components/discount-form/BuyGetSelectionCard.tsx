import {
  Card,
  BlockStack,
  Text,
  TextField,
  Button,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Box,
  ChoiceList,
  FormLayout,
} from "@shopify/polaris";
import { ImageIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useCallback } from "react";

export interface SelectedItem {
  id: string;
  title: string;
  imageUrl?: string;
}

type SelectionType = "PRODUCTS" | "COLLECTIONS";

interface BuyGetSelectionCardProps {
  label: string;
  description: string;
  selectionType: SelectionType;
  onSelectionTypeChange: (type: SelectionType) => void;
  selectedItems: SelectedItem[];
  onItemsChange: (items: SelectedItem[]) => void;
  quantity: string;
  onQuantityChange: (value: string) => void;
}

export function BuyGetSelectionCard({
  label,
  description,
  selectionType,
  onSelectionTypeChange,
  selectedItems,
  onItemsChange,
  quantity,
  onQuantityChange,
}: BuyGetSelectionCardProps) {
  const shopify = useAppBridge();

  const handleBrowse = useCallback(async () => {
    const type = selectionType === "PRODUCTS" ? "product" : "collection";
    const selected = await shopify.resourcePicker({
      type,
      multiple: true,
      selectionIds: selectedItems.map((item) => ({ id: item.id })),
      action: "select",
    });

    if (selected) {
      const items: SelectedItem[] = selected.map((s) => ({
        id: s.id,
        title: s.title,
        imageUrl: (s as { images?: { originalSrc?: string }[] }).images?.[0]?.originalSrc,
      }));
      onItemsChange(items);
    }
  }, [shopify, selectionType, selectedItems, onItemsChange]);

  const handleRemove = useCallback(
    (id: string) => {
      onItemsChange(selectedItems.filter((item) => item.id !== id));
    },
    [selectedItems, onItemsChange],
  );

  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h2" variant="headingMd">
            {label}
          </Text>
          <Text as="p" tone="subdued">
            {description}
          </Text>
        </BlockStack>

        <FormLayout>
          <TextField
            label="Quantity"
            type="number"
            value={quantity}
            onChange={onQuantityChange}
            min={1}
            autoComplete="off"
          />
        </FormLayout>

        <ChoiceList
          title="Selection type"
          titleHidden
          choices={[
            { label: "Specific products", value: "PRODUCTS" },
            { label: "Specific collections", value: "COLLECTIONS" },
          ]}
          selected={[selectionType]}
          onChange={([value]) => onSelectionTypeChange(value as SelectionType)}
        />

        <Button onClick={handleBrowse}>
          Browse {selectionType === "PRODUCTS" ? "products" : "collections"}
        </Button>

        {selectedItems.length > 0 ? (
          <ResourceList
            resourceName={{
              singular: selectionType === "PRODUCTS" ? "product" : "collection",
              plural: selectionType === "PRODUCTS" ? "products" : "collections",
            }}
            items={selectedItems}
            renderItem={(item) => (
              <ResourceItem
                id={item.id}
                media={
                  selectionType === "PRODUCTS" ? (
                    <Thumbnail
                      source={item.imageUrl || ImageIcon}
                      alt={item.title}
                      size="small"
                    />
                  ) : undefined
                }
                onClick={() => {}}
                shortcutActions={[
                  {
                    content: "Remove",
                    onAction: () => handleRemove(item.id),
                  },
                ]}
              >
                <Text as="span" variant="bodyMd" fontWeight="semibold">
                  {item.title}
                </Text>
              </ResourceItem>
            )}
          />
        ) : (
          <Box padding="400" background="bg-surface-secondary" borderRadius="200">
            <Text as="p" tone="subdued" alignment="center">
              No {selectionType === "PRODUCTS" ? "products" : "collections"} selected
            </Text>
          </Box>
        )}
      </BlockStack>
    </Card>
  );
}
