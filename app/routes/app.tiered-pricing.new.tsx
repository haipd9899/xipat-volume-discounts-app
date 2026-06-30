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
  BlockStack,
  Banner,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { DomainError } from "@domain/errors/DomainError";
import { createContainer } from "@infrastructure/di/container.server";
import {
  TierRowEditor,
  type TierFormData,
} from "@presentation/components/discount-form/TierRowEditor";
import {
  ProductSelectionCard,
  type AppliesTo,
  type SelectedProduct,
  type SelectedCollection,
} from "@presentation/components/discount-form/ProductSelectionCard";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();

  try {
    const result = await container.createTieredPricing.execute(session.shop, {
      title: formData.get("title") as string,
      appliesTo: formData.get("appliesTo") as "PRODUCTS" | "COLLECTIONS" | "ALL",
      productIds: JSON.parse((formData.get("productIds") as string) || "[]"),
      collectionIds: JSON.parse((formData.get("collectionIds") as string) || "[]"),
      tiers: JSON.parse((formData.get("tiers") as string) || "[]"),
      startsAt: (formData.get("startsAt") as string) || undefined,
      endsAt: (formData.get("endsAt") as string) || undefined,
    });

    return redirect(`/app/tiered-pricing/${result.id}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create discount";
    console.error("[CreateTieredPricing]", error);
    return data({ error: message }, { status: 400 });
  }
};

export default function NewTieredPricing() {
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [appliesTo, setAppliesTo] = useState<AppliesTo>("ALL");
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<SelectedCollection[]>([]);
  const [tiers, setTiers] = useState<TierFormData[]>([
    { minQuantity: "", maxQuantity: "", discountType: "PERCENTAGE", discountValue: "" },
  ]);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("title", title);
    formData.set("appliesTo", appliesTo);
    formData.set("productIds", JSON.stringify(selectedProducts.map((p) => p.id)));
    formData.set("collectionIds", JSON.stringify(selectedCollections.map((c) => c.id)));
    formData.set(
      "tiers",
      JSON.stringify(
        tiers.map((t, i) => ({
          minQuantity: parseInt(t.minQuantity) || 0,
          maxQuantity: t.maxQuantity ? parseInt(t.maxQuantity) : undefined,
          discountType: t.discountType,
          discountValue: parseFloat(t.discountValue) || 0,
          sortOrder: i,
        })),
      ),
    );
    submit(formData, { method: "post" });
  }, [title, appliesTo, selectedProducts, selectedCollections, tiers, submit]);

  return (
    <Page
      title="Create Tiered Pricing"
      backAction={{ onAction: () => navigate("/app/tiered-pricing") }}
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
                  helpText="Internal name for this discount"
                />
              </FormLayout>
            </Card>

            <TierRowEditor tiers={tiers} onChange={setTiers} />

            <ProductSelectionCard
              appliesTo={appliesTo}
              onAppliesToChange={setAppliesTo}
              selectedProducts={selectedProducts}
              selectedCollections={selectedCollections}
              onProductsChange={setSelectedProducts}
              onCollectionsChange={setSelectedCollections}
            />
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
