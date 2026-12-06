export function buildProductFilters(query) {
  const filters = { isActive: true };

  if (query.keyword) {
    const keyword = query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = { $regex: keyword, $options: 'i' };

    filters.$or = [{ name: match }, { description: match }];
  }

  if (query.category) {
    filters.category = query.category;
  }

  const minPrice = query['price[gte]'];
  const maxPrice = query['price[lte]'];

  if (minPrice !== undefined || maxPrice !== undefined) {
    filters.price = {};
    if (minPrice !== undefined) filters.price.$gte = minPrice;
    if (maxPrice !== undefined) filters.price.$lte = maxPrice;
  }

  const minRating = query['ratingsAverage[gte]'];
  if (minRating !== undefined) {
    filters.averageRating = { $gte: minRating };
  }

  if (query.inStock !== undefined) {
    filters.stock = query.inStock ? { $gt: 0 } : 0;
  }

  return filters;
}
export function buildProductQueryOptions({ sort = '-createdAt', page, limit }) {
  return {
    sort: `${sort} _id`,
    skip: (page - 1) * limit,
    limit,
  };
}