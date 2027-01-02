"use server";

// Types
import { ProductTypeWithVariantType } from "@/lib/types";

// Auth
import { getCurrentUser } from "@/lib/auth/current-user";

// Database
import { db } from "@/lib/db";

// Slugify
import slugify from "slugify";
import { generateUniqueSlug } from "@/lib/slug";

/**
 * Function: upsertProduct
 * Description: Upserts a product and its variant into the database,
 * ensuring proper association with the store
 * Access Level: Seller Only
 * Parameters:
 *   - product: ProductWithVariant object containing details of the product and its variant.
 *   - storeUrl: The URL of the store to which the product belongs.
 * Returns: Newly created or updated product or product variant details.
 */

export const upsertProduct = async (
  product: ProductTypeWithVariantType,
  storeUrl: string,
) => {
  try {
    // Get user
    const user = await getCurrentUser();

    // Check user is authenticated
    if (!user) throw new Error("Unauthenticated.");

    // Verify seller permission
    if (user.role !== "SELLER")
      throw new Error(
        "Unauthorized Access: Seller Privileges Required for Entry.",
      );

    // Check for product data
    if (!product) throw new Error("Please provide product data.");

    // Check if the product already exists
    const existingProduct = await db.product.findUnique({
      where: { id: product.productId },
    });

    // Find the store by URL
    const store = await db.store.findUnique({
      where: { url: storeUrl },
    });
    if (!store) throw new Error("Store not found");

    // Generate unique slugs for product and variant
    const productSlug = await generateUniqueSlug(
      slugify(product.name, {
        replacement: "-",
        lower: true,
        trim: true,
      }),
      "product"
    );
    const variantSlug = await generateUniqueSlug(
      slugify(product.variantName, {
        replacement: "-",
        lower: true,
        trim: true,
      }),
      "productVariant"
    );
  } catch (error) {
    console.log(error);
    throw error;
  }
};
