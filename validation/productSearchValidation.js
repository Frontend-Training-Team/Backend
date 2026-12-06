import Joi from 'joi';

const productSearchValidationSchema = Joi.object({
  keyword: Joi.string().trim().min(1).max(100),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  category: Joi.string().trim().lowercase().min(1),
    'price[gte]': Joi.number().min(0),
    'price[lte]': Joi.number().min(0).when('price[gte]', {
        is: Joi.exist(),
        then: Joi.number().min(Joi.ref('price[gte]')),
    }),
    'ratingsAverage[gte]': Joi.number().min(0).max(5),
    inStock: Joi.boolean(),
    sort: Joi.string().valid('price', '-price', '-createdAt', '-sold'),
    });

export { productSearchValidationSchema };