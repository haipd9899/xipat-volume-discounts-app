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
  const discounts = await container.listBuyXGetY.execute(session.shop);
  return { discounts };
};

export default function BuyXGetYList() {
  const { discounts } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  if (discounts.length === 0) {
    return (
      <Page title="Buy X Get Y">
        <Layout>
          <Layout.Section>
            <Card>
              <EmptyState
                heading="Create your first Buy X Get Y promotion"
                action={{
                  content: "Create promotion",
                  onAction: () => navigate("/app/buy-x-get-y/new"),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Reward customers with free or discounted products when they buy qualifying items.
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
      title="Buy X Get Y"
      primaryAction={{
        content: "Create promotion",
        onAction: () => navigate("/app/buy-x-get-y/new"),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <IndexTable
              resourceName={{ singular: "promotion", plural: "promotions" }}
              itemCount={discounts.length}
              headings={[
                { title: "Title" },
                { title: "Status" },
                { title: "Buy" },
                { title: "Get" },
                { title: "Created" },
              ]}
              selectable={false}
            >
              {discounts.map((discount) => (
                <IndexTable.Row
                  id={discount.id}
                  key={discount.id}
                  position={0}
                  onClick={() => navigate(`/app/buy-x-get-y/${discount.id}`)}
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
                    Buy {discount.buyQuantity}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    Get {discount.getQuantity}{" "}
                    {discount.discountType === "FREE" ? "free" : `at ${discount.discountValue}% off`}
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
