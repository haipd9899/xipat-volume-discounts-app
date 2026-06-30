import {
  BlockStack,
  Button,
  Card,
  FormLayout,
  Select,
  TextField,
  Text,
  InlineStack,
  Box,
} from "@shopify/polaris";
import { DeleteIcon } from "@shopify/polaris-icons";
import { useCallback } from "react";

export interface TierFormData {
  minQuantity: string;
  maxQuantity: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: string;
}

interface TierRowEditorProps {
  tiers: TierFormData[];
  onChange: (tiers: TierFormData[]) => void;
  errors?: Record<number, Record<string, string>>;
}

const EMPTY_TIER: TierFormData = {
  minQuantity: "",
  maxQuantity: "",
  discountType: "PERCENTAGE",
  discountValue: "",
};

export function TierRowEditor({ tiers, onChange, errors }: TierRowEditorProps) {
  const handleFieldChange = useCallback(
    (index: number, field: keyof TierFormData, value: string) => {
      const updated = tiers.map((tier, i) =>
        i === index ? { ...tier, [field]: value } : tier,
      );
      onChange(updated);
    },
    [tiers, onChange],
  );

  const handleAdd = useCallback(() => {
    onChange([...tiers, { ...EMPTY_TIER }]);
  }, [tiers, onChange]);

  const handleRemove = useCallback(
    (index: number) => {
      onChange(tiers.filter((_, i) => i !== index));
    },
    [tiers, onChange],
  );

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingMd">
            Discount Tiers
          </Text>
          <Button onClick={handleAdd}>Add tier</Button>
        </InlineStack>

        {tiers.length === 0 && (
          <Box padding="400" background="bg-surface-secondary" borderRadius="200">
            <Text as="p" tone="subdued" alignment="center">
              No tiers added yet. Click "Add tier" to get started.
            </Text>
          </Box>
        )}

        {tiers.map((tier, index) => {
          const tierErrors = errors?.[index];
          return (
            <Box
              key={index}
              padding="400"
              background="bg-surface-secondary"
              borderRadius="200"
            >
              <BlockStack gap="300">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="span" variant="bodySm" fontWeight="semibold">
                    Tier {index + 1}
                  </Text>
                  {tiers.length > 1 && (
                    <Button
                      icon={DeleteIcon}
                      variant="plain"
                      tone="critical"
                      onClick={() => handleRemove(index)}
                      accessibilityLabel={`Remove tier ${index + 1}`}
                    />
                  )}
                </InlineStack>

                <FormLayout>
                  <FormLayout.Group>
                    <TextField
                      label="Min quantity"
                      type="number"
                      value={tier.minQuantity}
                      onChange={(v) => handleFieldChange(index, "minQuantity", v)}
                      min={1}
                      autoComplete="off"
                      error={tierErrors?.minQuantity}
                    />
                    <TextField
                      label="Max quantity"
                      type="number"
                      value={tier.maxQuantity}
                      onChange={(v) => handleFieldChange(index, "maxQuantity", v)}
                      min={1}
                      autoComplete="off"
                      helpText="Optional"
                      error={tierErrors?.maxQuantity}
                    />
                  </FormLayout.Group>
                  <FormLayout.Group>
                    <Select
                      label="Discount type"
                      options={[
                        { label: "Percentage (%)", value: "PERCENTAGE" },
                        { label: "Fixed amount", value: "FIXED_AMOUNT" },
                      ]}
                      value={tier.discountType}
                      onChange={(v) =>
                        handleFieldChange(
                          index,
                          "discountType",
                          v as "PERCENTAGE" | "FIXED_AMOUNT",
                        )
                      }
                    />
                    <TextField
                      label="Discount value"
                      type="number"
                      value={tier.discountValue}
                      onChange={(v) => handleFieldChange(index, "discountValue", v)}
                      min={0}
                      max={tier.discountType === "PERCENTAGE" ? 100 : undefined}
                      autoComplete="off"
                      suffix={tier.discountType === "PERCENTAGE" ? "%" : undefined}
                      error={tierErrors?.discountValue}
                    />
                  </FormLayout.Group>
                </FormLayout>
              </BlockStack>
            </Box>
          );
        })}
      </BlockStack>
    </Card>
  );
}
