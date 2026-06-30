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
  BundleProductEditor,
  type BundleProductFormData,
} from "@presentation/components/discount-form/BundleProductEditor";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const formData = await request.formData();

  try {
    const result = await container.createBundleDiscount.execute(session.shop, {
      title: formData.get("title") as string,
      discountType: formData.get("discountType") as "PERCENTAGE" | "FIXED_AMOUNT",
      discountValue: parseFloat(formData.get("discountValue") as string) || 0,
      products: JSON.parse((formData.get("products") as string) || "[]"),
    });

    return redirect(`/app/bundle/${result.id}`);
  } catch (error) {
    return data(
      { error: error instanceof DomainError ? error.message : "Failed to create bundle" },
      { status: 400 },
    );
  }
};

export default function NewBundleDiscount() {
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("");
  const [products, setProducts] = useState<BundleProductFormData[]>([]);

  const handleSave = useCallback(() => {
    const formData = new FormData();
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
  }, [title, discountType, discountValue, products, submit]);

  return (
    <Page
      title="Create Bundle Discount"
      backAction={{ onAction: () => navigate("/app/bundle") }}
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
                  helpText="Internal name for this bundle discount"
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
    </Page>
  );
}
