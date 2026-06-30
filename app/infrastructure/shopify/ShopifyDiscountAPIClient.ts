import type { AdminApiContext } from "@shopify/shopify-app-react-router/server";
import type {
  IShopifyDiscountAPI,
  CreateDiscountInput,
  UpdateDiscountInput,
  ShopifyDiscountResult,
} from "@application/ports/IShopifyDiscountAPI";
import {
  DISCOUNT_AUTOMATIC_APP_CREATE,
  DISCOUNT_AUTOMATIC_APP_UPDATE,
  DISCOUNT_AUTOMATIC_APP_DELETE,
} from "./graphql/mutations/discountAutomaticApp";

export class ShopifyDiscountAPIClient implements IShopifyDiscountAPI {
  constructor(private readonly admin: AdminApiContext) {}

  async createAutomaticDiscount(
    input: CreateDiscountInput,
  ): Promise<ShopifyDiscountResult> {
    const functionId = process.env.SHOPIFY_DISCOUNT_FUNCTION_ID;
    if (!functionId) {
      throw new Error("SHOPIFY_DISCOUNT_FUNCTION_ID is not set in environment variables.");
    }

    const response = await this.admin.graphql(DISCOUNT_AUTOMATIC_APP_CREATE, {
      variables: {
        automaticAppDiscount: {
          title: input.title,
          functionId,
          startsAt: input.startsAt || new Date().toISOString(),
          endsAt: input.endsAt || null,
          metafields: [
            {
              namespace: "volume-discounts",
              key: "config",
              type: "json",
              value: input.metafieldConfig,
            },
          ],
        },
      },
    });

    const data = await response.json();
    const result = data.data?.discountAutomaticAppCreate;

    if (result?.userErrors?.length > 0) {
      return {
        discountId: "",
        success: false,
        errors: result.userErrors.map((e: { message: string }) => e.message),
      };
    }

    return {
      discountId: result?.automaticAppDiscount?.discountId ?? "",
      success: true,
    };
  }

  async updateAutomaticDiscount(
    input: UpdateDiscountInput,
  ): Promise<ShopifyDiscountResult> {
    const updateData: Record<string, unknown> = {};
    if (input.title) updateData.title = input.title;
    if (input.startsAt) updateData.startsAt = input.startsAt;
    if (input.endsAt !== undefined) updateData.endsAt = input.endsAt || null;
    if (input.metafieldConfig) {
      updateData.metafields = [
        {
          namespace: "volume-discounts",
          key: "config",
          type: "json",
          value: input.metafieldConfig,
        },
      ];
    }

    const response = await this.admin.graphql(DISCOUNT_AUTOMATIC_APP_UPDATE, {
      variables: {
        id: input.discountId,
        automaticAppDiscount: updateData,
      },
    });

    const data = await response.json();
    const result = data.data?.discountAutomaticAppUpdate;

    if (result?.userErrors?.length > 0) {
      return {
        discountId: input.discountId,
        success: false,
        errors: result.userErrors.map((e: { message: string }) => e.message),
      };
    }

    return { discountId: input.discountId, success: true };
  }

  async deleteAutomaticDiscount(
    discountId: string,
  ): Promise<ShopifyDiscountResult> {
    const response = await this.admin.graphql(DISCOUNT_AUTOMATIC_APP_DELETE, {
      variables: { id: discountId },
    });

    const data = await response.json();
    const result = data.data?.discountAutomaticDelete;

    if (result?.userErrors?.length > 0) {
      return {
        discountId,
        success: false,
        errors: result.userErrors.map((e: { message: string }) => e.message),
      };
    }

    return { discountId, success: true };
  }
}
