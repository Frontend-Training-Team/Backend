export const parseWishlistPagination = (req, _res, next) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    req.pagination = { page, limit, skip };
    next();
};