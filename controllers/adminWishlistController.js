import { WishlistModel } from "../models/wishlistModel.js";
import asyncHandler from "../utils/asyncHandler.js";

// Get all wishlists with pagination (Admin)
export const getAllWishlists = asyncHandler(async (req, res) => {
    const { page, limit, skip } = req.pagination;

    const [total, wishlists] = await Promise.all([
        WishlistModel.countDocuments(),
        WishlistModel.find()
            .populate("user", "username email phone avatar")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
        success: true,
        total,
        currentPage: page,
        totalPages,
        wishlists,
    });
});

// Get wishlist statistics (Admin)
export const getWishlistStats = asyncHandler(async (_req, res) => {
    const [totalWishlists, productsStats] = await Promise.all([
        WishlistModel.countDocuments(),
        WishlistModel.aggregate([
            { $unwind: "$products" },
            // التحقق أولاً من وجود المنتج الفعلي في قاعدة البيانات حتى لا تُحسب المنتجات المحذوفة
            {
                $lookup: {
                    from: "products",
                    localField: "products",
                    foreignField: "_id",
                    as: "productDetails",
                },
            },
            { $unwind: "$productDetails" },
            {
                $facet: {
                    totalCount: [{ $count: "total" }],
                    topProducts: [
                        {
                            $group: {
                                _id: "$products",
                                count: { $sum: 1 },
                                name: { $first: "$productDetails.name" },
                                images: { $first: "$productDetails.images" },
                            },
                        },
                        { $sort: { count: -1 } },
                        { $limit: 10 },
                        {
                            $project: {
                                _id: "$_id",
                                count: 1,
                                productId: "$_id",
                                name: 1,
                                image: {
                                    $ifNull: [{ $arrayElemAt: ["$images.url", 0] }, null],
                                },
                            },
                        },
                    ],
                },
            },
        ]),
    ]);

    const facetResult = productsStats[0] || {};
    const totalWishlistProducts = facetResult.totalCount?.[0]?.total || 0;
    const topProducts = facetResult.topProducts || [];

    res.status(200).json({
        success: true,
        statistics: {
            totalWishlists,
            totalWishlistProducts,
            topProducts,
        },
    });
});