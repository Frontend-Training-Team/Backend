import Joi from "joi";

const stringArrayOrSingle = Joi.alternatives().try(
  Joi.array().items(Joi.string().trim().min(1)),
  Joi.string().trim().min(1)
);

export const createProductSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200).required(),
  shortDescription: Joi.string().trim().min(10).max(500).required(),
  description: Joi.string().trim().min(20).required(),
  price: Joi.number().min(0).required(),
  discountPrice: Joi.number().min(0).max(Joi.ref("price")).default(0),
  stock: Joi.number().integer().min(0).default(0),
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
  discountPrice: Joi.number().min(0),
  stock: Joi.number().integer().min(0),
  sku: Joi.string().trim().allow("", null),
  category: Joi.string().trim().lowercase(),
  subcategory: Joi.string().trim().lowercase().allow("", null),
  brand: Joi.string().trim().allow("", null),
  tags: stringArrayOrSingle,
  featured: Joi.boolean(),
  isActive: Joi.boolean(),
  replaceImages: Joi.alternatives().try(Joi.boolean(), Joi.string().valid("true", "false")),
  removeImageIds: Joi.alternatives().try(
    Joi.array().items(Joi.string().trim()),
    Joi.string().trim()
  ),
}).min(1);
