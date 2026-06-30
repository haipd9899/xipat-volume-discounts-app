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
  const discounts = await container.listBundleDiscounts.execute(session.shop);
  return { discounts };
};

export default function BundleDiscountList() {
  const { discounts } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  if (discounts.length === 0) {
    return (
      <Page title="Bundle Discounts">
        <Layout>
          <Layout.Section>
            <Card>
              <EmptyState
                heading="Create your first bundle discount"
                action={{
                  content: "Create bundle",
                  onAction: () => navigate("/app/bundle/new"),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Encourage customers to buy product combos by offering bundle discounts.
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
      title="Bundle Discounts"
      primaryAction={{
        content: "Create bundle",
        onAction: () => navigate("/app/bundle/new"),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <IndexTable
              resourceName={{ singular: "bundle", plural: "bundles" }}
              itemCount={discounts.length}
              headings={[
                { title: "Title" },
                { title: "Status" },
                { title: "Products" },
                { title: "Discount" },
                { title: "Created" },
              ]}
              selectable={false}
            >
              {discounts.map((discount) => (
                <IndexTable.Row
                  id={discount.id}
                  key={discount.id}
                  position={0}
                  onClick={() => navigate(`/app/bundle/${discount.id}`)}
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
                    {discount.products.length} product{discount.products.length !== 1 ? "s" : ""}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {discount.discountType === "PERCENTAGE"
                      ? `${discount.discountValue}%`
                      : `$${discount.discountValue}`}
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
