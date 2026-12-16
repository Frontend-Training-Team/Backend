import Joi from "joi";
import mongoose from "mongoose";

const objectId = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.message("Invalid ID format");
  }
  return value;
};

const stringArrayOrSingle = Joi.alternatives().try(
  Joi.array().items(Joi.string().trim().min(1)),
  Joi.string().trim().min(1)
);

export const productIdParamSchema = Joi.object({
  id: Joi.string().custom(objectId).required(),
});

export const createProductSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200).required(),
  shortDescription: Joi.string().trim().min(10).max(500).required(),
  description: Joi.string().trim().min(20).required(),
  price: Joi.number().min(0).required(),
  discountPrice: Joi.number().min(0).max(Joi.ref("price")).default(0),
  stock: Joi.number().integer().min(0).required(),
  sku: Joi.string().trim().optional().allow("", null),
  category: Joi.string().trim().lowercase().required(),
  subcategory: Joi.string().trim().lowercase().optional().allow("", null),
  brand: Joi.string().trim().optional().allow("", null),
  tags: stringArrayOrSingle.optional(),
  featured: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
});

export const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200),
  shortDescription: Joi.string().trim().min(10).max(500),
  description: Joi.string().trim().min(20),
  price: Joi.number().min(0),
  discountPrice: Joi.number().min(0)
    .when("price", { is: Joi.exist(), then: Joi.number().max(Joi.ref("price")) })
    .optional().allow(null),
  stock: Joi.number().integer().min(0),
  sku: Joi.string().trim().allow("", null),
  category: Joi.string().trim().lowercase(),
  subcategory: Joi.string().trim().lowercase().allow("", null),
  brand: Joi.string().trim().allow("", null),
  tags: stringArrayOrSingle,
  featured: Joi.boolean(),
  isActive: Joi.boolean(),
  deletedImages: Joi.alternatives().try(
    Joi.array().items(Joi.string().trim().min(1)),
    Joi.string().trim().min(1)
  ),
});

export const productSearchValidationSchema = Joi.object({
  search: Joi.string().trim().min(1).max(100),
  category: Joi.string().trim().min(1),
  subcategory: Joi.string().trim().min(1),
  brand: Joi.string().trim().min(1),
  tags: Joi.string().trim().min(1),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0).when('minPrice', {
    is: Joi.exist(),
    then: Joi.number().min(Joi.ref('minPrice')),
  }),
  sort: Joi.string().valid('price_asc', 'price_desc', 'rating', 'popular', 'oldest'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});
