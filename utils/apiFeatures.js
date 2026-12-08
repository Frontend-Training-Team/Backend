function textMatch(value) {
  return {
    $regex: value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    $options: 'i',
  };
}

export function buildProductFilters(query) {
  const filters = { isActive: true };

  if (query.search) {
    const match = textMatch(query.search);
    filters.$or = [{ name: match }, { description: match }, { brand: match }];
  }

  for (const field of ['category', 'subcategory', 'brand']) {
    if (query[field]) filters[field] = textMatch(query[field]);
  }

  if (query.tags) {
    const tags = query.tags.split(',').map(tag => tag.trim()).filter(Boolean);
    if (tags.length) filters.tags = { $in: tags };
  }

  const { minPrice, maxPrice } = query;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filters.price = {};
    if (minPrice !== undefined) filters.price.$gte = minPrice;
    if (maxPrice !== undefined) filters.price.$lte = maxPrice;
  }

  return filters;
}

const sortFields = {
  price_asc: 'price',
  price_desc: '-price',
  rating: '-averageRating',
  oldest: 'createdAt',
};

export function buildProductQueryOptions({ sort, page = 1, limit = 10 } = {}) {
  return {
    sort: `${sortFields[sort] ?? '-createdAt'} _id`,
    skip: (page - 1) * limit,
    limit,
  };
}
