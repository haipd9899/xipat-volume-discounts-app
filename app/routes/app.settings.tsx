import { data } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useActionData, useSubmit } from "react-router";
import { useState, useCallback } from "react";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  Select,
  BlockStack,
  Banner,
  Checkbox,
  Text,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const settings = await prisma.appSettings.findUnique({
    where: { shop: session.shop },
  });

  return {
    settings: settings ?? {
      enableTieredPricing: true,
      enableBundleDiscount: true,
      enableBuyXGetY: true,
      defaultLanguage: "en",
    },
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();

  try {
    await prisma.appSettings.upsert({
      where: { shop: session.shop },
      create: {
        shop: session.shop,
        enableTieredPricing: formData.get("enableTieredPricing") === "true",
        enableBundleDiscount: formData.get("enableBundleDiscount") === "true",
        enableBuyXGetY: formData.get("enableBuyXGetY") === "true",
        defaultLanguage: (formData.get("defaultLanguage") as string) || "en",
      },
      update: {
        enableTieredPricing: formData.get("enableTieredPricing") === "true",
        enableBundleDiscount: formData.get("enableBundleDiscount") === "true",
        enableBuyXGetY: formData.get("enableBuyXGetY") === "true",
        defaultLanguage: (formData.get("defaultLanguage") as string) || "en",
      },
    });

    return { success: true, error: null };
  } catch (error) {
    return data(
      { success: false, error: "Failed to save settings" },
      { status: 400 },
    );
  }
};

export default function Settings() {
  const { settings } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const shopify = useAppBridge();

  const [enableTieredPricing, setEnableTieredPricing] = useState(settings.enableTieredPricing);
  const [enableBundleDiscount, setEnableBundleDiscount] = useState(settings.enableBundleDiscount);
  const [enableBuyXGetY, setEnableBuyXGetY] = useState(settings.enableBuyXGetY);
  const [defaultLanguage, setDefaultLanguage] = useState(settings.defaultLanguage);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("enableTieredPricing", String(enableTieredPricing));
    formData.set("enableBundleDiscount", String(enableBundleDiscount));
    formData.set("enableBuyXGetY", String(enableBuyXGetY));
    formData.set("defaultLanguage", defaultLanguage);
    submit(formData, { method: "post" });
    shopify.toast.show("Settings saved");
  }, [enableTieredPricing, enableBundleDiscount, enableBuyXGetY, defaultLanguage, submit, shopify]);

  return (
    <Page
      title="Settings"
      primaryAction={{ content: "Save", onAction: handleSave }}
    >
      <Layout>
        <Layout.AnnotatedSection
          title="Discount types"
          description="Enable or disable discount types for your store."
        >
          <Card>
            <BlockStack gap="400">
              {actionData?.error && (
                <Banner tone="critical">{actionData.error}</Banner>
              )}
              {actionData?.success && (
                <Banner tone="success">Settings saved successfully.</Banner>
              )}

              <Checkbox
                label="Tiered Pricing"
                helpText="Volume discounts based on quantity purchased"
                checked={enableTieredPricing}
                onChange={setEnableTieredPricing}
              />
              <Checkbox
                label="Bundle Discount"
                helpText="Discounts when customers buy product combos"
                checked={enableBundleDiscount}
                onChange={setEnableBundleDiscount}
              />
              <Checkbox
                label="Buy X Get Y"
                helpText="Reward customers with free or discounted products"
                checked={enableBuyXGetY}
                onChange={setEnableBuyXGetY}
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Widget language"
          description="Default language for the storefront discount widget."
        >
          <Card>
            <FormLayout>
              <Select
                label="Default language"
                options={[
                  { label: "English", value: "en" },
                  { label: "Vietnamese", value: "vi" },
                  { label: "French", value: "fr" },
                  { label: "German", value: "de" },
                  { label: "Spanish", value: "es" },
                  { label: "Japanese", value: "ja" },
                  { label: "Chinese", value: "zh" },
                ]}
                value={defaultLanguage}
                onChange={setDefaultLanguage}
                helpText="The widget will auto-detect store locale when possible, falling back to this language."
              />
            </FormLayout>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}
