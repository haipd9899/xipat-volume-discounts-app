import { redirect, data } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  useLoaderData,
  useActionData,
  useNavigate,
  useSubmit,
} from "react-router";
import { useState, useCallback } from "react";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  BlockStack,
  Banner,
  Modal,
  Text,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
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
import { StatusBadge } from "@presentation/components/common/StatusBadge";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const discount = await container.getTieredPricing.execute(params.id!);
  if (!discount) throw new Response("Not found", { status: 404 });
  return { discount };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();
  const intent = formData.get("intent");

  try {
    if (intent === "delete") {
      await container.deleteTieredPricing.execute(params.id!, session.shop);
      return redirect("/app/tiered-pricing");
    }

    if (intent === "save") {
      await container.updateTieredPricing.execute({
        id: params.id!,
        title: formData.get("title") as string,
        appliesTo: formData.get("appliesTo") as "PRODUCTS" | "COLLECTIONS" | "ALL",
        productIds: JSON.parse((formData.get("productIds") as string) || "[]"),
        collectionIds: JSON.parse((formData.get("collectionIds") as string) || "[]"),
        tiers: JSON.parse((formData.get("tiers") as string) || "[]"),
      });
      return { success: true, error: null };
    }
  } catch (error) {
    return data(
      { success: false, error: error instanceof DomainError ? error.message : "Operation failed" },
      { status: 400 },
    );
  }

  return { success: false, error: null };
};

export default function EditTieredPricing() {
  const { discount } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();
  const shopify = useAppBridge();

  const [title, setTitle] = useState(discount.title);
  const [appliesTo, setAppliesTo] = useState<AppliesTo>(discount.appliesTo);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    discount.productIds.map((id: string) => ({ id, title: id })),
  );
  const [selectedCollections, setSelectedCollections] = useState<SelectedCollection[]>(
    discount.collectionIds.map((id: string) => ({ id, title: id })),
  );
  const [tiers, setTiers] = useState<TierFormData[]>(
    discount.tiers.map((t) => ({
      minQuantity: String(t.minQuantity),
      maxQuantity: t.maxQuantity ? String(t.maxQuantity) : "",
      discountType: t.discountType as "PERCENTAGE" | "FIXED_AMOUNT",
      discountValue: String(t.discountValue),
    })),
  );
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "save");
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
    shopify.toast.show("Discount saved");
  }, [title, appliesTo, selectedProducts, selectedCollections, tiers, submit, shopify]);

  const handleDelete = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "delete");
    submit(formData, { method: "post" });
  }, [submit]);

  return (
    <Page
      title={discount.title}
      backAction={{ onAction: () => navigate("/app/tiered-pricing") }}
      primaryAction={{ content: "Save", onAction: handleSave }}
      secondaryActions={[
        {
          content: "Delete",
          destructive: true,
          onAction: () => setShowDeleteModal(true),
        },
      ]}
      titleMetadata={<StatusBadge status={discount.status} />}
    >
      <Layout>
        <Layout.Section>
          <BlockStack gap="500">
            {actionData?.error && (
              <Banner tone="critical">{actionData.error}</Banner>
            )}
            {actionData?.success && (
              <Banner tone="success">Discount updated successfully.</Banner>
            )}

            <Card>
              <FormLayout>
                <TextField
                  label="Title"
                  value={title}
                  onChange={setTitle}
                  autoComplete="off"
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

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete discount?"
        primaryAction={{
          content: "Delete",
          destructive: true,
          onAction: handleDelete,
        }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setShowDeleteModal(false) },
        ]}
      >
        <Modal.Section>
          <Text as="p">
            This will permanently delete "{discount.title}" and remove the
            corresponding Shopify discount. This action cannot be undone.
          </Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
