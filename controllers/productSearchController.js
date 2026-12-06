import ProductModel from '../models/productModel.js';
import { OrderModel } from '../models/orderModel.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildProductFilters,
  buildProductQueryOptions,
} from '../utils/apiFeatures.js';

export const searchProducts = asyncHandler(async (req, res) => {
  const value = req.query;

  const filters = buildProductFilters(value);
  const { sort, skip, limit } = buildProductQueryOptions(value);

  const productsQuery = value.sort === '-sold'
    ? ProductModel.aggregate([
      { $match: filters },
      {
        $lookup: {
          from: OrderModel.collection.name,
          localField: '_id',
          foreignField: 'items.product',
          let: { productId: '$_id' },
          pipeline: [
            { $match: { paymentStatus: 'paid', status: { $ne: 'cancelled' } } },
            { $unwind: '$items' },
            { $match: { $expr: { $eq: ['$items.product', '$$productId'] } } },
            { $group: { _id: null, quantity: { $sum: '$items.quantity' } } },
          ],
          as: 'sales',
        },
      },
      { $set: { sold: { $ifNull: [{ $first: '$sales.quantity' }, 0] } } },
      { $sort: { sold: -1, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      { $unset: ['sales', 'sold'] },
    ])
    : ProductModel.find(filters).sort(sort).skip(skip).limit(limit).lean();

  const [products, totalResults] = await Promise.all([
    productsQuery.exec(),
    ProductModel.countDocuments(filters).exec(),
  ]);

  return res.status(200).json({
    success: true,
    results: products.length,
    data: products,
    totalResults,
    totalPages: Math.ceil(totalResults / limit),
    currentPage: value.page,
  });
});

