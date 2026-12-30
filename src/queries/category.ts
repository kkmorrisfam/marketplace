"use server"

/**  Function: upsertCategory
 * Description: Upserts a category into the database, updating if it exists or creating a new one if not.
 * Permission Level: Admin only
 * Parameters: 
 *      -category: Category object containing details of the category to be upserted.
 * Returns: Updated or newly created category details
 * */

import { getCurrentUser } from "@/lib/auth/current-user"
//import { Category } from "@/generated/prisma/client"; 
import { db } from "@/lib/db";

// we only need the following fields for the form, not all of the Category fields
// we will let prisma generate the other fields
type UpsertCategoryInput = {
    id?: string;
    name: string;
    image: string;
    url: string;
    featured: boolean;
}

//export const upsertCategory=async(category: Category)=> {
export const upsertCategory=async(category: UpsertCategoryInput)=> {
    try {
        //Get current user from session token
        const user = await getCurrentUser();

        // Check to see if user is authenticated
        if (!user) throw new Error('Unauthenticated.');

        // Verify admin permission
        if (user.role !== "ADMIN") throw new Error("Admin Privilages Required for Entry")

        // Check to see of category is provided
        if (!category) throw new Error("Please provide category data.");

        // Check for duplicate category name or URL    
        const existingCategory = await db.category.findFirst({
            where: {
                AND: [
                {
                    // check for either same name or url
                    OR: [
                    { name: category.name },
                    { url: category.url },
                    ],
                },
                // is the catetory id there?
                category.id
                    ? {
                        NOT: {
                        id: category.id,
                        },
                    }
                    : {},
                ],
            },
        });
 
        // Throw error if category name is a duplicate
        if (existingCategory) {
            let errorMessage="";
            if(existingCategory.name===category.name) {
                errorMessage = "A category with the same name already exists.";
            } else if (existingCategory.url === category.url) {
                errorMessage = "A category with the same URL already exists.";                
            }
            throw new Error(errorMessage);
        }

        // Upsert category into the database
        // can use this version if I manually create a cuid first, but we're letting the database do it.
        /*const SubCategoryDetails = await db.category.upsert({
            where: {
                id: category.id,                
            },
            update: category,
            create: category,
        });
        return SubCategoryDetails;
        */
        
        // Upsert category into the database
        if (category.id) {
            return await db.category.update({
                where: {
                id: category.id,
                },
                data: {
                name: category.name,
                image: category.image,
                url: category.url,
                featured: category.featured,
                },
            });
        }

        return await db.category.create({
            data: {
                name: category.name,
                image: category.image,
                url: category.url,
                featured: category.featured,
            },
        });

    } catch (error) {
        // Log and re-throw any errors
        console.error(error);
        throw error;
    }
}

/**
 * Function: getAllCategories
 * Description: Retrives all categories from the database.
 * Permission level: public
 * Returns: Array of categories sorted by updatedAt date in descending order.
 */

export const getAllCategories = async()=>{
    // Get all categires from the database
    const categories = await db.category.findMany({
        orderBy: {
            updatedAt: "desc",
        },
    });
    return categories;

}

/**
 * Function: getAllSubCategoriesForCategory
 * Description: Retrives all sub categories for a category from the database.
 * Permission level: public
 * Returns: Array of sub categories sorted by updatedAt date in descending order.
 */

export const getAllSubCategoriesForCategory = async(categoryId: string)=>{
    // Get all subcategories of category from the database
    const subCategories = await db.subCategory.findMany({
        where:{
            categoryId,
        },
        orderBy: {
            updatedAt: "desc",
        },
    });
    return subCategories;

}

// Function: getCategory
// Description: Retrieves a specific category from the database.
// Access Level: Public
// Parameters:
//   - categoryId: The ID of the category to be retrieved.
// Returns: Details of the requested category.
export const getCategory = async (categoryId: string) => {
  // Ensure category ID is provided
  if (!categoryId) throw new Error("Please provide category ID.");

  // Retrieve category
  const category = await db.category.findUnique({
    where: {
      id: categoryId,
    },
  });
  return category;
};

// Function: deleteCategory
// Description: Deletes a category from the database.
// Permission Level: Admin only
// Parameters:
//   - categoryId: The ID of the category to be deleted.
// Returns: Response indicating success or failure of the deletion operation.
export const deleteCategory = async (categoryId: string) => {
  // Get current user
  const user = await getCurrentUser();

  // Check if user is authenticated
  if (!user) throw new Error("Unauthenticated.");

  // Verify admin permission
  if (user.role !== "ADMIN")
    throw new Error(
      "Unauthorized Access: Admin Privileges Required for Entry."
    );

  // Ensure category ID is provided
  if (!categoryId) throw new Error("Please provide category ID.");

  // Delete category from the database
  const response = await db.category.delete({
    where: {
      id: categoryId,
    },
  });
  return response;
};