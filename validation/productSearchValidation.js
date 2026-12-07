import Joi from 'joi';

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
