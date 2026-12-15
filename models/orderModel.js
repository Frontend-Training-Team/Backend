import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        image: {
            type: String,
            default: "",
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
    },
    { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
        country: {
            type: String,
            required: true,
            trim: true,
        },
        city: {
            type: String,
            required: true,
            trim: true,
        },
        address: {
            type: String,
            required: true,
            trim: true,
        },
        postalCode: {
            type: String,
            required: true,
            trim: true,
        },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: function (items) {
                    return Array.isArray(items) && items.length > 0;
                },
                message: "An order must contain at least one item.",
            },
        },
        shippingAddress: {
            type: shippingAddressSchema,
            required: true,
        },
        paymentMethod: {
            type: String,
            enum: ["cash", "stripe", "paypal", "paymob"],
            default: "cash",
        },
        stripeSessionId: {
            type: String,
            default: null,
        },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending",
            index: true,
        },
        transactionId: {
            type: String,
            default: null,
        },
        subtotal: {
            type: Number,
            default: 0,
            min: 0,
        },
        shippingFee: {
            type: Number,
            default: 0,
            min: 0,
        },
        tax: {
            type: Number,
            default: 0,
            min: 0,
        },
        discount: {
            type: Number,
            default: 0,
            min: 0,
        },
        totalPrice: {
            type: Number,
            default: 0,
            min: 0,
        },
        status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "returned",
            ],
            default: "pending",
            index: true,
        },
        paidAt: {
            type: Date,
            default: null,
        },
        deliveredAt: {
            type: Date,
            default: null,
        },
        cancelledAt: {
            type: Date,
            default: null,
        },
        customerNote: {
            type: String,
            maxlength: 1000,
            trim: true,
        },
        adminNote: {
            type: String,
            maxlength: 1000,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

orderSchema.pre("validate", function () {
    const itemsSubtotal = Array.isArray(this.items)
        ? this.items.reduce(
            (sum, item) => sum + (item.price || 0) * (item.quantity || 0),
            0
        )
        : 0;

    this.subtotal = Math.round(itemsSubtotal * 100) / 100;
    this.shippingFee = this.subtotal >= 1000 ? 0 : 50;
    this.tax = Math.round(this.subtotal * 0.14 * 100) / 100;

    const discountAmount = Math.max(0, Number(this.discount) || 0);
    const rawTotal =
        this.subtotal + this.shippingFee + this.tax - discountAmount;

    this.totalPrice = Math.max(0, Math.round(rawTotal * 100) / 100);
});

orderSchema.pre("save", function () {
    if (this.isModified("paymentStatus") && this.paymentStatus === "paid" && !this.paidAt) {
        this.paidAt = new Date();
    }

    if (this.isModified("status")) {
        if (this.status === "delivered" && !this.deliveredAt) {
            this.deliveredAt = new Date();
        }
        if (this.status === "cancelled" && !this.cancelledAt) {
            this.cancelledAt = new Date();
        }
    }
});

const OrderModel = mongoose.model("Order", orderSchema);

export { OrderModel };
export default OrderModel;
