import { db } from "./db";

// Supported models for generating unique slugs
const slugQueries = {
  product: (slug: string) =>
    db.product.findFirst({
      where: { slug },
    }),

  productVariant: (slug: string) =>
    db.productVariant.findFirst({
      where: { slug },
    }),
};

// create type based on slugQueries. Typescript will automatically
// include any additional models you add to the object in the future
type SlugModel = keyof typeof slugQueries;

// Helper function to generate a unique slug
export const generateUniqueSlug = async (
  baseSlug: string,
  model: SlugModel,
  separator: string = "-",
): Promise<string> => {
  let slug = baseSlug;
  let suffix = 1;

  while (true) {
    const existingRecord = await slugQueries[model](slug);

    if (!existingRecord) {
      break;
    }

    slug = `${baseSlug}${separator}${suffix}`;
    suffix += 1;
  }

  return slug;
};