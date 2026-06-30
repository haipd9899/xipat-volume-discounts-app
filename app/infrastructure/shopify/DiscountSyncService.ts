import type { AdminApiContext } from "@shopify/shopify-app-react-router/server";
import type { ITieredPricingRepository } from "@domain/repository-interfaces/ITieredPricingRepository";
import type { IBundleDiscountRepository } from "@domain/repository-interfaces/IBundleDiscountRepository";
import type { IBuyXGetYRepository } from "@domain/repository-interfaces/IBuyXGetYRepository";
import type { IDiscountSyncPort } from "@application/ports/IDiscountSyncPort";
import prisma from "../../db.server";

const FUNCTION_HANDLE =
  process.env.SHOPIFY_DISCOUNT_FUNCTION_HANDLE ?? "volume-discounts";

const METAFIELD_NAMESPACE = "volume-discounts";
const METAFIELD_KEY = "config";

const CREATE_DISCOUNT_NODE = `#graphql
  mutation discountAutomaticAppCreate($automaticAppDiscount: DiscountAutomaticAppInput!) {
    discountAutomaticAppCreate(automaticAppDiscount: $automaticAppDiscount) {
      automaticAppDiscount {
        discountId
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const SET_METAFIELD = `#graphql
  mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        key
        namespace
        value
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const GET_DISCOUNT_NODE = `#graphql
  query getDiscount($id: ID!) {
    automaticDiscountNode(id: $id) {
      id
    }
  }
`;

const FIND_DISCOUNT_BY_TITLE = `#graphql
  query findDiscountByTitle($query: String!) {
    automaticDiscountNodes(first: 5, query: $query) {
      nodes {
        automaticDiscount {
          ... on DiscountAutomaticApp {
            discountId
            title
          }
        }
      }
    }
  }
`;

export class DiscountSyncService implements IDiscountSyncPort {
  constructor(
    private readonly admin: AdminApiContext,
    private readonly tieredRepo: ITieredPricingRepository,
    private readonly bundleRepo: IBundleDiscountRepository,
    private readonly bxgyRepo: IBuyXGetYRepository,
  ) {}

  /**
   * Đảm bảo shop có 1 discount node. Tạo mới nếu chưa có hoặc bị xóa trên Shopify.
   */
  async ensureDiscountNode(shop: string): Promise<string | null> {
    const settings = await prisma.appSettings.findUnique({ where: { shop } });
    const existingGid = settings?.shopifyDiscountId ?? null;

    if (existingGid && (await this.verifyNode(existingGid))) {
      return existingGid;
    }

    const gid = await this.createNode();
    if (!gid) return null;

    await prisma.appSettings.upsert({
      where: { shop },
      create: { shop, shopifyDiscountId: gid },
      update: { shopifyDiscountId: gid },
    });

    return gid;
  }

  /**
   * Query tất cả ACTIVE rules từ DB, build combined metafield, push lên discount node.
   */
  async syncAllRules(shop: string): Promise<void> {
    console.log(`[DiscountSync] syncAllRules called for shop=${shop}`);
    try {
      await this._syncAllRules(shop);
    } catch (err) {
      console.error(`[DiscountSync] syncAllRules THREW for shop=${shop}:`, err);
    }
  }

  private async _syncAllRules(shop: string): Promise<void> {
    const nodeGid = await this.ensureDiscountNode(shop);
    if (!nodeGid) {
      console.error(`[DiscountSync] Cannot get discount node for shop=${shop}`);
      return;
    }

    const [tieredList, bundleList, bxgyList] = await Promise.all([
      this.tieredRepo.findByShop(shop),
      this.bundleRepo.findByShop(shop),
      this.bxgyRepo.findByShop(shop),
    ]);

    const payload = {
      tiered: tieredList
        .filter((r) => r.status.value === "ACTIVE")
        .map((r) => ({
          id: r.id,
          title: r.title,
          appliesTo: r.productSelection.type,
          productIds: r.productSelection.productIds,
          collectionIds: r.productSelection.collectionIds,
          tiers: r.tiers.map((t) => ({
            minQuantity: t.quantityRange.min,
            maxQuantity: t.quantityRange.max ?? null,
            discountType: t.discountValue.type,
            discountValue: t.discountValue.value,
          })),
        })),

      bundle: bundleList
        .filter((r) => r.status.value === "ACTIVE")
        .map((r) => ({
          id: r.id,
          title: r.title,
          products: r.requiredProducts.map((p) => ({
            productId: p.productId,
            quantity: p.quantity,
          })),
          discountType: r.discountValue.type,
          discountValue: r.discountValue.value,
        })),

      bxgy: bxgyList
        .filter((r) => r.status.value === "ACTIVE")
        .map((r) => ({
          id: r.id,
          title: r.title,
          buyType: r.buySelection.type,
          buyProductIds: r.buySelection.productIds,
          buyQuantity: r.buyQuantity,
          getType: r.getSelection.type,
          getProductIds: r.getSelection.productIds,
          getQuantity: r.getQuantity,
          discountType: r.discountValue.type,
          discountValue: r.discountValue.value,
          maxUses: r.maxUses ?? null,
        })),
    };

    const metafieldValue = JSON.stringify(payload);

    console.log(`[DiscountSync] Setting metafield on nodeGid=${nodeGid}`);
    console.log(`[DiscountSync] Payload:`, metafieldValue);

    const response = await this.admin.graphql(SET_METAFIELD, {
      variables: {
        metafields: [
          {
            ownerId: nodeGid,
            namespace: METAFIELD_NAMESPACE,
            key: METAFIELD_KEY,
            type: "json",
            value: metafieldValue,
          },
        ],
      },
    });

    const data = await response.json();
    console.log(`[DiscountSync] metafieldsSet response:`, JSON.stringify(data));

    const errors = data.data?.metafieldsSet?.userErrors ?? [];
    if (errors.length) {
      console.error(`[DiscountSync] metafieldsSet errors:`, JSON.stringify(errors));
    } else {
      console.log(
        `[DiscountSync] Synced shop=${shop}: ` +
          `${payload.tiered.length} tiered, ${payload.bundle.length} bundle, ${payload.bxgy.length} bxgy`,
      );
    }
  }

  private async createNode(): Promise<string | null> {
    try {
      const response = await this.admin.graphql(CREATE_DISCOUNT_NODE, {
        variables: {
          automaticAppDiscount: {
            title: "Volume Discounts",
            functionHandle: FUNCTION_HANDLE,
            startsAt: new Date().toISOString(),
          },
        },
      });
      const data = await response.json();
      const result = data.data?.discountAutomaticAppCreate;
      if (result?.userErrors?.length) {
        const isTitleDuplicate = result.userErrors.some(
          (e: { message: string }) => e.message?.toLowerCase().includes("unique"),
        );
        if (isTitleDuplicate) {
          console.log(`[DiscountSync] Title duplicate — querying existing node`);
          return this.findExistingNode();
        }
        console.error(`[DiscountSync] Create node errors:`, JSON.stringify(result.userErrors));
        return null;
      }
      return result?.automaticAppDiscount?.discountId ?? null;
    } catch (err) {
      console.error(`[DiscountSync] createNode error:`, err);
      return null;
    }
  }

  private async findExistingNode(): Promise<string | null> {
    try {
      const response = await this.admin.graphql(FIND_DISCOUNT_BY_TITLE, {
        variables: { query: "title:Volume Discounts" },
      });
      const data = await response.json();
      const nodes = data.data?.automaticDiscountNodes?.nodes ?? [];
      for (const node of nodes) {
        const discount = node.automaticDiscount;
        if (discount?.title === "Volume Discounts" && discount?.discountId) {
          console.log(`[DiscountSync] Found existing node: ${discount.discountId}`);
          return discount.discountId;
        }
      }
      console.error(`[DiscountSync] Could not find existing discount node`);
      return null;
    } catch (err) {
      console.error(`[DiscountSync] findExistingNode error:`, err);
      return null;
    }
  }

  private async verifyNode(gid: string): Promise<boolean> {
    try {
      const response = await this.admin.graphql(GET_DISCOUNT_NODE, {
        variables: { id: gid },
      });
      const data = await response.json();
      return !!data.data?.automaticDiscountNode?.id;
    } catch {
      return false;
    }
  }
}
