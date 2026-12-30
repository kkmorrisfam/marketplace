"use client"

// Prisma model, schema
import { Category, SubCategory } from "@/generated/prisma/client";
import { ProductFormSchema } from "@/lib/schemas";

// React, Next.js
import { FC, useEffect, useState } from "react";
import {useForm, useWatch} from 'react-hook-form';
import { useRouter } from "next/navigation";

// utilities
import * as z from "zod";
import {zodResolver} from "@hookform/resolvers/zod";
import { toast } from "sonner";
import ImageUpload from "../shared/image-upload";

// components
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// Queries
import { upsertStore } from "@/queries/store";
import { getAllSubCategoriesForCategory } from "@/queries/category";

// Types
import { ProductTypeWithVariantType } from "@/lib/types";
import ImagesPreviewGrid from "../shared/images-preview-grid";
import ClickToAddInputs from "./click-to-add";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";



//interface from store schema already defined
interface ProductDetailsProps {
    data?:ProductTypeWithVariantType;
    categories: Category[];
    storeUrl: string;
}

const ProductDetails: FC<ProductDetailsProps> = ({
  data,
  categories, 
  storeUrl
})=>{
    // Hook for routing
    const router = useRouter();

    // State for subCategories
    const [subCategories, setSubCategories] = useState<SubCategory[]>([])

     // Temporary state for images
    const [images, setImages] = useState <{ url: string }[]>([]);

    // state for colors
    const [colors, setColors] = useState<{color: string}[]>(
      data?.colors ?? [{ color: ""}],
      // [
      //   {color: "", hex: ""}
      // ]
    );

    // state for sizes
    const [sizes, setSizes] = useState<
    {size: string; price:number; quantity:number;discount:number}[]
    >([{ size: "", quantity:1, price: 0.01, discount:0 }]);

    // form hook for managing form state and validation
    // z.infer extracts type from Zod schema
    const form = useForm<
        //z.infer<typeof ProductFormSchema>>({ // replace with z.input and z.output so input allows any type or undefined and resolver works with input not output type
        z.input<typeof ProductFormSchema>, unknown,
        z.output<typeof ProductFormSchema>
        >({
            mode:"onChange",  // form validation onChange
            resolver: zodResolver(ProductFormSchema),
            defaultValues: {
                // Setting default form values from data (if available)
                name: data?.name ?? "",
                description: data?.description,
                variantName: data?.variantName,
                variantDescription: data?.variantDescription,
                images: data?.images || [],
                categoryId: data?.categoryId,
                subCategoryId: data?.subCategoryId,
                brand: data?.brand,
                sku: data?.sku,
                colors: data?.colors || [{color: ""}],
                sizes: data?.sizes,
                keywords: data?.keywords,
                isSale: data?.isSale,
            },   
        });
    
    {/** create subscription to form control categoryId */}
    const selectedCategoryId = useWatch({
      control: form.control,
      name: "categoryId",
    });

    // UseEffect to get subCategories when user pick/change a category
    useEffect(()=>{    
      let ignore = false;
     
      const getSubCategories = async ()=> {
        
        // if there's no selected CategoryId, then clear array and return
        // if (!selectedCategoryId) {
        //   setSubCategories([]);
        //   return;
        // }
        // const getSubCategories = async ()=> {
          if (!selectedCategoryId) return;

          try {
            const response = await getAllSubCategoriesForCategory(
              selectedCategoryId
            );

            if (!ignore) {
              setSubCategories(response);
            }
            
          } catch (error) {
            if (!ignore) {
              console.error("Error retrieving subcategories: ", error);
            }
          };
        //}
      };

      getSubCategories();

      return () => {
        ignore = true;
      };

    },[selectedCategoryId]);    

    // Extract errors state from form
    const errors = form.formState.errors;  

    // Loading status based on form submission
    const isLoading = form.formState.isSubmitting;

    // Reset form values when data changes
    useEffect(()=> {
        if (data) {
            form.reset(data)
        }
    }, [data, form])
    
    // Synchronize selected colors with React Hook Form
    useEffect(() => {
      form.setValue("colors", colors, {
        shouldDirty: true,  // tells React Hook form to track whether the color field has changed.
        shouldValidate: true,  // tells it to validate the updated colors against zod schema.
      });
    }, [colors, form]);


    // Submit handler for form submission
    // need to conform to name, logo, url, featured fields
    const handleSubmit = async(values:z.infer<typeof ProductFormSchema>) => {
          // console.log(values);
          try {
            console.log("FORM VALUES: ", values)
            // Upserting Store data
            const response = await upsertStore({             
              id: data?.id,   //if data has id, get it
             // form values
              name: values.name,
              description: values.description,
              email: values.email,
              phone: values.phone,
              logo: values.logo[0].url,
              cover: values.cover[0].url,
              url: values.url,
              featured: values.featured ?? false,           
             // use database auto created date/time?
              //createdAt: new Date(), 
              //updatedAt: new Date(),
            })

            // Display success message
            toast.success(
              data?.id
               ? "Store has been updated."
               : `Congratulations! "${response?.name}" has been created.`
            );

            // Redirect or Refresh data
            if (data?.id) {
              router.refresh();
            } else {
              router.push("/dashboard/seller/stores");
            }
          } catch (error) {
            // handling form submission errors
            console.log(error);
            toast.error("Oops!", {
              description: 
                error instanceof Error
                ? error.message
                : "An unexpected error occurred.",
            })
          }
    }
    

    // Whenever colors, sizes, keywords change, we update the form values
    useEffect(()=> {
      form.setValue("colors", colors);
      form.setValue("sizes", sizes);
    },[form, colors, sizes]);


    // console.log("*forms watch----->", form.watch());
    // console.log("*colors watch ---->", colors);
    // console.log("form colors----->", form.watch().colors);
    // console.log("form sizes----->", form.watch().sizes);
    return <AlertDialog>
        <Card className="w-full">
            <CardHeader>
                <CardTitle>Product Information</CardTitle>
                <CardDescription>
                    {data?.productId && data?.variantId
                        ? `Update information for ${data?.name}.` 
                        : "Let's create a product. You can edit the product later from the products page."}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form 
                        onSubmit={form.handleSubmit(handleSubmit)}
                        className="space-y-4"
                    >
                      {/* Images - colors*/}                       
                      <div className="flex flex-col gap-y-6 xl:flex-row">
                         {/* Images */}
                        <FormField                          
                          control={form.control}
                          name="images"
                          render={({ field })=>(
                            <FormItem  >
                              <FormControl>
                              <div>
                                <ImagesPreviewGrid 
                                    images={field.value}
                                    onRemove={(url) => {
                                      const updatedImages = field.value.filter(
                                        (img) => img.url !== url
                                      );
                                      setImages(updatedImages);
                                      field.onChange(updatedImages);
                                    }}   
                                    colors={colors}
                                    setColors={setColors}                               />
                                <FormMessage className="mt-4!" />
                                <ImageUpload
                                  dontShowPreview 
                                  type="standard"
                                  value={field.value.map((image) => image.url)}
                                  disabled={isLoading}
                                  onChange={(url)=> {
                                    
                                    const updatedImages = [
                                      ...form.getValues("images"),
                                      {url},
                                    ];
                                    setImages(updatedImages);
                                    field.onChange(updatedImages);
                                  }}
                                  onRemove={(url)=>
                                    field.onChange([
                                      ...field.value.filter(
                                        (current) => current.url !== url
                                      ),
                                    ])
                                  }
                                />
                              </div>
                              </FormControl>

                            </FormItem>
                           )
                          }                        
                        />
                        {/* Colors */}                       
                        <div className="w-full flex flex-col gap-y-3 xl:pl-5">
                          <ClickToAddInputs
                            details={data?.colors || colors}
                            setDetails={setColors}
                            initialDetail={{ color: "" }}
                            header="Colors"
                            colorPicker
                          /> 
                          
                          
                          {errors.colors && (
                            <span className="text-sm font-medium text-destructive">
                              {errors.colors.message}
                            </span>
                          )}
                          
                        </div>
        
                      </div>

                      {/* Name */}
                      <div className="flex flex-col lg:flex-row gap-4">                      
                        <FormField                         
                          control={form.control}
                          name="name"
                          render={({ field })=>(
                            <FormItem className="flex-1">
                              <FormLabel>Product name</FormLabel>
                              <FormControl>
                                <Input placeholder="Product Name" {...field} disabled={isLoading} /> 
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}                            
                        />
                        <FormField                         
                          control={form.control}
                          name="variantName"
                          render={({ field })=>(
                            <FormItem className="flex-1">
                              <FormLabel>Secondary name</FormLabel>
                              <FormControl>
                                <Input placeholder="Name" {...field} disabled={isLoading} /> 
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}                            
                        />
                      </div>

                       {/* Description*/}
                       <div className="flex flex-col lg:flex-row gap-4"> 
                        <FormField                         
                          control={form.control}
                          name="description"
                          render={({ field })=>(
                            <FormItem className="flex-1">
                              <FormLabel>Product description</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Description" {...field} disabled={isLoading} /> 
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}                            
                        />
                         <FormField                         
                          control={form.control}
                          name="variantDescription"
                          render={({ field })=>(
                            <FormItem className="flex-1">
                              <FormLabel>Secondary description</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Description" {...field} disabled={isLoading} /> 
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}                            
                        />
                       </div> 

                      {/* Category - SubCategory*/} 
                      <div className="flex gap-4">
                        <FormField                           
                          control={form.control}
                          name="categoryId"
                          render={ ({ field }) => (
                            <FormItem className="flex-1">
                                <FormLabel>Product Category</FormLabel>
                               
                                  <Select
                                      disabled={isLoading || categories.length==0}
                                      {/*onValueChange={field.onChange}*/}
                                      onValueChange={(value) => {
                                        if (value === field.value) return;

                                        field.onChange(value);

                                        // Clear the previous list of available subcategories
                                        // can't do this in the useEffect
                                        setSubCategories([]);

                                        // Clear the previously selected subcategory
                                        form.setValue("subCategoryId", "", {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                        });
                                    }}
                                      value={field.value}
                                      defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue defaultValue={field.value} placeholder="Select a category"/>
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {
                                        categories.map((category) =>(
                                          <SelectItem key={category.id} value={category.id} >
                                            {category.name}
                                          </SelectItem>
                                        ))
                                      }
                                    </SelectContent>
                                  </Select>                               
                                <FormMessage />
                            </FormItem>
                          )}
                        />
                      { selectedCategoryId && (
                        <FormField                           
                          control={form.control}
                          name="subCategoryId"
                          render={ ({ field }) => (
                            <FormItem className="flex-1">
                                <FormLabel>Product Subcategory</FormLabel>
                               
                                  <Select
                                      disabled={isLoading || categories.length==0}
                                      onValueChange={field.onChange}
                                      value={field.value}
                                      defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue defaultValue={field.value} placeholder="Select a category"/>
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {
                                        
                                          subCategories
                                          .filter((sub) => sub.categoryId === selectedCategoryId)
                                          .map((sub) => (
                                             <SelectItem key={sub.id} value={sub.id} >
                                            {sub.name}
                                          </SelectItem>
                                        ))
                                      }
                                    </SelectContent>
                                  </Select>                               
                                <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      </div>

                      {/* Sizes */}
                      <div className="w-full flex flex-col gap-y-3 xl:pl-5">
                        <ClickToAddInputs 
                          details={sizes}
                          setDetails={setSizes}
                          initialDetail={{size: "", quantity:1, price:0.01, discount:0}}
                          header="Sizes,  Quantities,  Prices,  Discounts"
                        />
                        { errors.sizes && (
                          <span className="text-sm font-medium text-destructive">
                              {errors.sizes.message}
                            </span>
                        )}
                          
                      </div>

                      {/* Email - Phone*/}

                        <Button 
                          type="submit" 
                          disabled={isLoading}>
                          {isLoading
                            ? "loading..."
                            : data?.productId && data.variantId
                            ? "Save Store information"
                            : "Create Store"
                          }
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    </AlertDialog>
}

export default ProductDetails;