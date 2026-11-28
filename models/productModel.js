import mongoose from "mongoose";
import slugify from "slugify";

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: {
                validator: Number.isInteger,
                message: "Rating must be an integer between 1 and 5",
            },
        },
        comment: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 1000,
        },
    },
    {
        timestamps: true,
    }
);

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 200,
        },
        slug: {
            type: String,
            unique: true,
            lowercase: true,
        },
        shortDescription: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 500,
        },
        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 20,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        discountPrice: {
            type: Number,
            min: 0,
            default: 0,
            validate: {
                validator: function (value) {
                    return value <= this.price;
                },
                message: "Discount price cannot exceed original price",
            },
        },
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
            validate: {
                validator: Number.isInteger,
                message: "Stock must be an integer",
            },
        },
        sku: {
            type: String,
            unique: true,
            trim: true,
            sparse: true,
        },
        images: {
            type: [
                {
                    url: {
                        type: String,
                        required: true,
                        trim: true,
                    },
                    public_id: {
                        type: String,
                        required: true,
                        trim: true,
                    },
                },
            ],
            validate: {
                validator: function (images) {
                    return Array.isArray(images) && images.length >= 1 && images.length <= 5;
                },
                message: "Product must have between 1 and 5 images",
            },
            required: true,
        },
        category: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
        },
        subcategory: {
            type: String,
            trim: true,
            lowercase: true,
        },
        brand: {
            type: String,
            trim: true,
        },
        tags: {
            type: [String],
            default: [],
        },
        reviews: {
            type: [reviewSchema],
            default: [],
        },
        averageRating: {
            type: Number,
            default: 0,
        },
        numReviews: {
            type: Number,
            default: 0,
        },
        featured: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

productSchema.pre("save", async function () {
    if (!this.isModified("name")) return;

    const baseSlug = slugify(this.name, {
        lower: true,
        strict: true,
    });

    let uniqueSlug = baseSlug;
    let counter = 1;

    while (
        await mongoose.models.Product.exists({
            slug: uniqueSlug,
            _id: { $ne: this._id },
        })
    ) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
    }

    this.slug = uniqueSlug;
});

productSchema.methods.calcAverageRating = function () {
    this.numReviews = this.reviews.length;

    if (this.numReviews === 0) {
        this.averageRating = 0;
        return;
    }

    const totalRating = this.reviews.reduce(
        (sum, review) => sum + review.rating,
        0
    );

    this.averageRating = Number((totalRating / this.numReviews).toFixed(1));
};

// Full-text search index across product name, description, and brand.
productSchema.index({
    name: "text",
    description: "text",
    brand: "text",
});

// Compound index for filtering by category and sorting by price (ascending) or createdAt (descending).
productSchema.index({ category: 1, price: 1, createdAt: -1 });

// Index for faster filtering and sorting by brand (ascending).
productSchema.index({ brand: 1 });

// Index for faster sorting by highest averageRating (descending).
productSchema.index({ averageRating: -1 });

const ProductModel = mongoose.model("Product", productSchema);

export default ProductModel;
