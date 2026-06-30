import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Button,
  IndexTable,
  EmptyState,
  Box,
  InlineGrid,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { createContainer } from "@infrastructure/di/container.server";
import { StatusBadge } from "@presentation/components/common/StatusBadge";

interface DiscountSummary {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);

  const [tieredPricings, bundles, bxgys] = await Promise.all([
    container.listTieredPricing.execute(session.shop),
    container.listBundleDiscounts.execute(session.shop),
    container.listBuyXGetY.execute(session.shop),
  ]);

  const countByStatus = (items: { status: string }[]) => ({
    active: items.filter((i) => i.status === "ACTIVE").length,
    draft: items.filter((i) => i.status === "DRAFT").length,
    scheduled: items.filter((i) => i.status === "SCHEDULED").length,
    expired: items.filter((i) => i.status === "EXPIRED").length,
    total: items.length,
  });

  const recent: DiscountSummary[] = [
    ...tieredPricings.map((d) => ({ id: d.id, title: d.title, type: "Tiered Pricing", status: d.status, createdAt: d.createdAt })),
    ...bundles.map((d) => ({ id: d.id, title: d.title, type: "Bundle", status: d.status, createdAt: d.createdAt })),
    ...bxgys.map((d) => ({ id: d.id, title: d.title, type: "Buy X Get Y", status: d.status, createdAt: d.createdAt })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return {
    tieredPricing: countByStatus(tieredPricings),
    bundle: countByStatus(bundles),
    buyXGetY: countByStatus(bxgys),
    recent,
  };
};

function SummaryCard({
  title,
  counts,
  onAction,
}: {
  title: string;
  counts: { active: number; draft: number; scheduled: number; total: number };
  onAction: () => void;
}) {
  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h3" variant="headingSm">
            {title}
          </Text>
          <Button size="slim" onClick={onAction}>
            Create
          </Button>
        </InlineStack>
        <Text as="p" variant="headingLg">
          {counts.total}
        </Text>
        <InlineStack gap="300">
          {counts.active > 0 && (
            <Text as="span" tone="success">
              {counts.active} active
            </Text>
          )}
          {counts.draft > 0 && (
            <Text as="span" tone="subdued">
              {counts.draft} draft
            </Text>
          )}
          {counts.scheduled > 0 && (
            <Text as="span" tone="caution">
              {counts.scheduled} scheduled
            </Text>
          )}
        </InlineStack>
      </BlockStack>
    </Card>
  );
}

export default function Index() {
  const { tieredPricing, bundle, buyXGetY, recent } =
    useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const totalDiscounts = tieredPricing.total + bundle.total + buyXGetY.total;

  if (totalDiscounts === 0) {
    return (
      <Page title="Volume Discounts">
        <Layout>
          <Layout.Section>
            <Card>
              <EmptyState
                heading="Start creating discounts"
                action={{
                  content: "Create tiered pricing",
                  onAction: () => navigate("/app/tiered-pricing/new"),
                }}
                secondaryAction={{
                  content: "Create bundle",
                  onAction: () => navigate("/app/bundle/new"),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Create volume discounts to encourage customers to buy more.
                  Choose from tiered pricing, bundle discounts, or buy X get Y promotions.
                </p>
              </EmptyState>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <Page title="Volume Discounts">
      <Layout>
        <Layout.Section>
          <BlockStack gap="500">
            <InlineGrid columns={3} gap="400">
              <SummaryCard
                title="Tiered Pricing"
                counts={tieredPricing}
                onAction={() => navigate("/app/tiered-pricing/new")}
              />
              <SummaryCard
                title="Bundle Discounts"
                counts={bundle}
                onAction={() => navigate("/app/bundle/new")}
              />
              <SummaryCard
                title="Buy X Get Y"
                counts={buyXGetY}
                onAction={() => navigate("/app/buy-x-get-y/new")}
              />
            </InlineGrid>

            {recent.length > 0 && (
              <Card padding="0">
                <Box padding="400" paddingBlockEnd="0">
                  <Text as="h2" variant="headingMd">
                    Recent discounts
                  </Text>
                </Box>
                <IndexTable
                  resourceName={{ singular: "discount", plural: "discounts" }}
                  itemCount={recent.length}
                  headings={[
                    { title: "Title" },
                    { title: "Type" },
                    { title: "Status" },
                    { title: "Created" },
                  ]}
                  selectable={false}
                >
                  {recent.map((discount) => {
                    const path =
                      discount.type === "Tiered Pricing"
                        ? `/app/tiered-pricing/${discount.id}`
                        : discount.type === "Bundle"
                          ? `/app/bundle/${discount.id}`
                          : `/app/buy-x-get-y/${discount.id}`;

                    return (
                      <IndexTable.Row
                        id={discount.id}
                        key={discount.id}
                        position={0}
                        onClick={() => navigate(path)}
                      >
                        <IndexTable.Cell>
                          <Text as="span" variant="bodyMd" fontWeight="semibold">
                            {discount.title}
                          </Text>
                        </IndexTable.Cell>
                        <IndexTable.Cell>{discount.type}</IndexTable.Cell>
                        <IndexTable.Cell>
                          <StatusBadge status={discount.status} />
                        </IndexTable.Cell>
                        <IndexTable.Cell>
                          {new Date(discount.createdAt).toLocaleDateString()}
                        </IndexTable.Cell>
                      </IndexTable.Row>
                    );
                  })}
                </IndexTable>
              </Card>
            )}
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
