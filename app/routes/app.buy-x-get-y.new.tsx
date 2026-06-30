import { redirect, data } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useActionData, useNavigate, useSubmit } from "react-router";
import { useState, useCallback } from "react";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  Select,
  BlockStack,
  Banner,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { DomainError } from "@domain/errors/DomainError";
import { createContainer } from "@infrastructure/di/container.server";
import {
  BuyGetSelectionCard,
  type SelectedItem,
} from "@presentation/components/discount-form/BuyGetSelectionCard";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();

  try {
    const buyType = formData.get("buyType") as "PRODUCTS" | "COLLECTIONS";
    const getType = formData.get("getType") as "PRODUCTS" | "COLLECTIONS";

    const result = await container.createBuyXGetY.execute(session.shop, {
      title: formData.get("title") as string,
      buyType,
      buyProductIds: buyType === "PRODUCTS" ? JSON.parse((formData.get("buyItemIds") as string) || "[]") : [],
      buyCollectionIds: buyType === "COLLECTIONS" ? JSON.parse((formData.get("buyItemIds") as string) || "[]") : [],
      buyQuantity: parseInt(formData.get("buyQuantity") as string) || 1,
      getType,
      getProductIds: getType === "PRODUCTS" ? JSON.parse((formData.get("getItemIds") as string) || "[]") : [],
      getCollectionIds: getType === "COLLECTIONS" ? JSON.parse((formData.get("getItemIds") as string) || "[]") : [],
      getQuantity: parseInt(formData.get("getQuantity") as string) || 1,
      discountType: formData.get("discountType") as "PERCENTAGE" | "FREE",
      discountValue: parseFloat(formData.get("discountValue") as string) || 0,
      maxUses: formData.get("maxUses") ? parseInt(formData.get("maxUses") as string) : undefined,
    });

    return redirect(`/app/buy-x-get-y/${result.id}`);
  } catch (error) {
    return data(
      { error: error instanceof DomainError ? error.message : "Failed to create promotion" },
      { status: 400 },
    );
  }
};

export default function NewBuyXGetY() {
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [buyType, setBuyType] = useState<"PRODUCTS" | "COLLECTIONS">("PRODUCTS");
  const [buyItems, setBuyItems] = useState<SelectedItem[]>([]);
  const [buyQuantity, setBuyQuantity] = useState("1");
  const [getType, setGetType] = useState<"PRODUCTS" | "COLLECTIONS">("PRODUCTS");
  const [getItems, setGetItems] = useState<SelectedItem[]>([]);
  const [getQuantity, setGetQuantity] = useState("1");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FREE">("FREE");
  const [discountValue, setDiscountValue] = useState("100");
  const [maxUses, setMaxUses] = useState("");

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("title", title);
    formData.set("buyType", buyType);
    formData.set("buyItemIds", JSON.stringify(buyItems.map((i) => i.id)));
    formData.set("buyQuantity", buyQuantity);
    formData.set("getType", getType);
    formData.set("getItemIds", JSON.stringify(getItems.map((i) => i.id)));
    formData.set("getQuantity", getQuantity);
    formData.set("discountType", discountType);
    formData.set("discountValue", discountType === "FREE" ? "100" : discountValue);
    if (maxUses) formData.set("maxUses", maxUses);
    submit(formData, { method: "post" });
  }, [title, buyType, buyItems, buyQuantity, getType, getItems, getQuantity, discountType, discountValue, maxUses, submit]);

  return (
    <Page
      title="Create Buy X Get Y"
      backAction={{ onAction: () => navigate("/app/buy-x-get-y") }}
      primaryAction={{ content: "Save", onAction: handleSave }}
    >
      <Layout>
        <Layout.Section>
          <BlockStack gap="500">
            {actionData?.error && (
              <Banner tone="critical">{actionData.error}</Banner>
            )}

            <Card>
              <FormLayout>
                <TextField
                  label="Title"
                  value={title}
                  onChange={setTitle}
                  autoComplete="off"
                  helpText="Internal name for this promotion"
                />
              </FormLayout>
            </Card>

            <BuyGetSelectionCard
              label="Customer buys"
              description="Set the products and quantity customers must buy"
              selectionType={buyType}
              onSelectionTypeChange={setBuyType}
              selectedItems={buyItems}
              onItemsChange={setBuyItems}
              quantity={buyQuantity}
              onQuantityChange={setBuyQuantity}
            />

            <BuyGetSelectionCard
              label="Customer gets"
              description="Set the products and quantity customers receive"
              selectionType={getType}
              onSelectionTypeChange={setGetType}
              selectedItems={getItems}
              onItemsChange={setGetItems}
              quantity={getQuantity}
              onQuantityChange={setGetQuantity}
            />

            <Card>
              <FormLayout>
                <Select
                  label="Discount on 'Get' products"
                  options={[
                    { label: "Free (100% off)", value: "FREE" },
                    { label: "Percentage off", value: "PERCENTAGE" },
                  ]}
                  value={discountType}
                  onChange={(v) => setDiscountType(v as "PERCENTAGE" | "FREE")}
                />
                {discountType === "PERCENTAGE" && (
                  <TextField
                    label="Discount percentage"
                    type="number"
                    value={discountValue}
                    onChange={setDiscountValue}
                    min={0}
                    max={100}
                    autoComplete="off"
                    suffix="%"
                  />
                )}
                <TextField
                  label="Max uses per order"
                  type="number"
                  value={maxUses}
                  onChange={setMaxUses}
                  min={1}
                  autoComplete="off"
                  helpText="Leave empty for unlimited"
                />
              </FormLayout>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
