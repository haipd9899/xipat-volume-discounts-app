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
  Select,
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
  BuyGetSelectionCard,
  type SelectedItem,
} from "@presentation/components/discount-form/BuyGetSelectionCard";
import { StatusBadge } from "@presentation/components/common/StatusBadge";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const discount = await container.getBuyXGetY.execute(params.id!);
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
      await container.deleteBuyXGetY.execute(params.id!, session.shop);
      return redirect("/app/buy-x-get-y");
    }

    if (intent === "save") {
      const buyType = formData.get("buyType") as "PRODUCTS" | "COLLECTIONS";
      const getType = formData.get("getType") as "PRODUCTS" | "COLLECTIONS";

      await container.updateBuyXGetY.execute({
        id: params.id!,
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

export default function EditBuyXGetY() {
  const { discount } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();
  const shopify = useAppBridge();

  const [title, setTitle] = useState(discount.title);
  const [buyType, setBuyType] = useState<"PRODUCTS" | "COLLECTIONS">(discount.buyType);
  const [buyItems, setBuyItems] = useState<SelectedItem[]>(
    (discount.buyType === "PRODUCTS" ? discount.buyProductIds : discount.buyCollectionIds)
      .map((id: string) => ({ id, title: id })),
  );
  const [buyQuantity, setBuyQuantity] = useState(String(discount.buyQuantity));
  const [getType, setGetType] = useState<"PRODUCTS" | "COLLECTIONS">(discount.getType);
  const [getItems, setGetItems] = useState<SelectedItem[]>(
    (discount.getType === "PRODUCTS" ? discount.getProductIds : discount.getCollectionIds)
      .map((id: string) => ({ id, title: id })),
  );
  const [getQuantity, setGetQuantity] = useState(String(discount.getQuantity));
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FREE">(discount.discountType);
  const [discountValue, setDiscountValue] = useState(String(discount.discountValue));
  const [maxUses, setMaxUses] = useState(discount.maxUses ? String(discount.maxUses) : "");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "save");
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
    shopify.toast.show("Promotion saved");
  }, [title, buyType, buyItems, buyQuantity, getType, getItems, getQuantity, discountType, discountValue, maxUses, submit, shopify]);

  const handleDelete = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "delete");
    submit(formData, { method: "post" });
  }, [submit]);

  return (
    <Page
      title={discount.title}
      backAction={{ onAction: () => navigate("/app/buy-x-get-y") }}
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
              <Banner tone="success">Promotion updated successfully.</Banner>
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

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete promotion?"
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
