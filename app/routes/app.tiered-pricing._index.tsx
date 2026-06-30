import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import {
  Page,
  Layout,
  Card,
  IndexTable,
  Text,
  EmptyState,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { createContainer } from "@infrastructure/di/container.server";
import { StatusBadge } from "@presentation/components/common/StatusBadge";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const container = createContainer(admin, session.shop);
  const discounts = await container.listTieredPricing.execute(session.shop);
  return { discounts };
};

export default function TieredPricingList() {
  const { discounts } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  if (discounts.length === 0) {
    return (
      <Page title="Tiered Pricing">
        <Layout>
          <Layout.Section>
            <Card>
              <EmptyState
                heading="Create your first tiered pricing discount"
                action={{
                  content: "Create discount",
                  onAction: () => navigate("/app/tiered-pricing/new"),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Encourage customers to buy more by offering discounts based on
                  quantity purchased.
                </p>
              </EmptyState>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <Page
      title="Tiered Pricing"
      primaryAction={{
        content: "Create discount",
        onAction: () => navigate("/app/tiered-pricing/new"),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <IndexTable
              resourceName={{
                singular: "discount",
                plural: "discounts",
              }}
              itemCount={discounts.length}
              headings={[
                { title: "Title" },
                { title: "Status" },
                { title: "Tiers" },
                { title: "Created" },
              ]}
              selectable={false}
            >
              {discounts.map((discount) => (
                <IndexTable.Row
                  id={discount.id}
                  key={discount.id}
                  position={0}
                  onClick={() =>
                    navigate(`/app/tiered-pricing/${discount.id}`)
                  }
                >
                  <IndexTable.Cell>
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {discount.title}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <StatusBadge status={discount.status} />
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {discount.tiers.length} tier
                    {discount.tiers.length !== 1 ? "s" : ""}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {new Date(discount.createdAt).toLocaleDateString()}
                  </IndexTable.Cell>
                </IndexTable.Row>
              ))}
            </IndexTable>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
