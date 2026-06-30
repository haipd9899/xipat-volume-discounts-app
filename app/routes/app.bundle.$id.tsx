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
  BundleProductEditor,
  type BundleProductFormData,
} from "@presentation/components/discount-form/BundleProductEditor";
import { StatusBadge } from "@presentation/components/common/StatusBadge";

const GET_PRODUCTS = `#graphql
  query getProducts($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product { id title featuredImage { url } }
    }
  }
`;

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const discount = await container.getBundleDiscount.execute(params.id!);
  if (!discount) throw new Response("Not found", { status: 404 });

  const productIds = discount.products.map((p) => p.productId);
  const res = await admin.graphql(GET_PRODUCTS, { variables: { ids: productIds } });
  const gqlData = await res.json();
  const productMap = new Map<string, { title: string; imageUrl?: string }>(
    (gqlData.data?.nodes ?? []).filter(Boolean).map((n: { id: string; title: string; featuredImage?: { url: string } }) => [
      n.id,
      { title: n.title, imageUrl: n.featuredImage?.url },
    ]),
  );

  return { discount, productMap: Object.fromEntries(productMap) };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();
  const intent = formData.get("intent");

  try {
    if (intent === "delete") {
      await container.deleteBundleDiscount.execute(params.id!, session.shop);
      return redirect("/app/bundle");
    }

    if (intent === "save") {
      await container.updateBundleDiscount.execute({
        id: params.id!,
        title: formData.get("title") as string,
        discountType: formData.get("discountType") as "PERCENTAGE" | "FIXED_AMOUNT",
        discountValue: parseFloat(formData.get("discountValue") as string) || 0,
        products: JSON.parse((formData.get("products") as string) || "[]"),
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

export default function EditBundleDiscount() {
  const { discount, productMap } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();
  const shopify = useAppBridge();

  const [title, setTitle] = useState(discount.title);
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">(
    discount.discountType,
  );
  const [discountValue, setDiscountValue] = useState(String(discount.discountValue));
  const [products, setProducts] = useState<BundleProductFormData[]>(
    discount.products.map((p) => ({
      productId: p.productId,
      title: productMap[p.productId]?.title ?? p.productId,
      imageUrl: productMap[p.productId]?.imageUrl,
      quantity: String(p.quantity),
    })),
  );
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "save");
    formData.set("title", title);
    formData.set("discountType", discountType);
    formData.set("discountValue", discountValue);
    formData.set(
      "products",
      JSON.stringify(
        products.map((p) => ({
          productId: p.productId,
          quantity: parseInt(p.quantity) || 1,
        })),
      ),
    );
    submit(formData, { method: "post" });
    shopify.toast.show("Bundle saved");
  }, [title, discountType, discountValue, products, submit, shopify]);

  const handleDelete = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "delete");
    submit(formData, { method: "post" });
  }, [submit]);

  return (
    <Page
      title={discount.title}
      backAction={{ onAction: () => navigate("/app/bundle") }}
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
              <Banner tone="success">Bundle updated successfully.</Banner>
            )}

            <Card>
              <FormLayout>
                <TextField
                  label="Title"
                  value={title}
                  onChange={setTitle}
                  autoComplete="off"
                />
                <FormLayout.Group>
                  <Select
                    label="Discount type"
                    options={[
                      { label: "Percentage (%)", value: "PERCENTAGE" },
                      { label: "Fixed amount", value: "FIXED_AMOUNT" },
                    ]}
                    value={discountType}
                    onChange={(v) => setDiscountType(v as "PERCENTAGE" | "FIXED_AMOUNT")}
                  />
                  <TextField
                    label="Discount value"
                    type="number"
                    value={discountValue}
                    onChange={setDiscountValue}
                    min={0}
                    max={discountType === "PERCENTAGE" ? 100 : undefined}
                    autoComplete="off"
                    suffix={discountType === "PERCENTAGE" ? "%" : undefined}
                  />
                </FormLayout.Group>
              </FormLayout>
            </Card>

            <BundleProductEditor products={products} onChange={setProducts} />
          </BlockStack>
        </Layout.Section>
      </Layout>

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete bundle?"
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
