import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  if (session) {
    // Clean up all shop data
    await db.tieredPricing.deleteMany({ where: { shop } });
    await db.bundleDiscount.deleteMany({ where: { shop } });
    await db.buyXGetY.deleteMany({ where: { shop } });
    await db.appSettings.deleteMany({ where: { shop } });
    await db.session.deleteMany({ where: { shop } });
  }

  return new Response();
};
