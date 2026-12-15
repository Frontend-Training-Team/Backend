import Stripe from "stripe";
import { CartModel } from "../models/cartModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createCheckoutSession = asyncHandler(async (req, res, next) => {
    const cart = await CartModel.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
        return next(new CreateAppError("Cart is empty", 400));
    }

    // 1. تجهيز كل منتج في السلة كعنصر مستقل بصورته واسمه وسعره
    const lineItems = cart.items.map((item) => ({
        price_data: {
            currency: "egp",
            product_data: {
                name: item.name,
                ...(item.image && { images: [item.image] }), // يبعت الصورة لو موجودة
            },
            unit_amount: Math.round(item.price * 100),
        },
        quantity: item.quantity,
    }));

    // 2. إضافة سطر الضريبة (14%) عشان الإجمالي يطابق OrderModel بالظبط
    const subtotal = cart.subtotal;
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    if (tax > 0) {
        lineItems.push({
            price_data: {
                currency: "egp",
                product_data: {
                    name: "VAT (14%)",
                },
                unit_amount: Math.round(tax * 100),
            },
            quantity: 1,
        });
    }

    // 3. تجهيز مصاريف الشحن (مجاني لو >= 1000 وإلا 50 جنيه)
    const shippingFee = subtotal >= 1000 ? 0 : 50;

    // 4. لو فيه كوبون خصم مطبق في السلة، نعمله خصم يظهر في Stripe
    const discounts = [];
    if (cart.discountAmount > 0) {
        const stripeCoupon = await stripe.coupons.create({
            amount_off: Math.round(cart.discountAmount * 100),
            currency: "egp",
            duration: "once",
            name: cart.coupon?.code || "Discount",
        });
        discounts.push({ coupon: stripeCoupon.id });
    }

    // 5. إنشاء الجلسة بكل التفاصيل
    const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: req.user.email,
        line_items: lineItems,
        shipping_options: [
            {
                shipping_rate_data: {
                    type: "fixed_amount",
                    fixed_amount: {
                        amount: shippingFee * 100,
                        currency: "egp",
                    },
                    display_name: shippingFee === 0 ? "Free Shipping" : "Standard Shipping",
                },
            },
        ],
        ...(discounts.length > 0 && { discounts }),
        metadata: {
            userId: req.user._id.toString(),
            cartId: cart._id.toString(),
            shippingAddress: JSON.stringify(req.body.shippingAddress),
        },
        success_url: `${process.env.FRONTEND_URL}/orders?status=success`,
        cancel_url: `${process.env.FRONTEND_URL}/cart?status=cancel`,
    });

    res.status(200).json({
        status: "success",
        checkoutUrl: session.url,
    });
});

export const stripeWebhook = asyncHandler(async (req, res) => {
    const sig = req.headers["stripe-signature"];
    let event;

    try {
        // التحقق إن الرسالة جاية فعلاً من Stripe مش من حد بيزيفها
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // لما الدفع يتم بنجاح
    if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const { userId, cartId, shippingAddress } = session.metadata;

        // 1. نجيب السلة عشان ناخد المنتجات والخصم
        const cart = await CartModel.findById(cartId);
        if (cart && cart.items.length > 0) {
            // 2. إنشاء الأوردر (OrderModel هيحسب subtotal و tax و shippingFee و totalPrice لوحده)
            await OrderModel.create({
                user: userId,
                items: cart.items,
                shippingAddress: JSON.parse(shippingAddress),
                paymentMethod: "stripe",
                paymentStatus: "paid",
                transactionId: session.payment_intent,
                stripeSessionId: session.id,
                discount: cart.discountAmount || 0,
                status: "confirmed",
            });

            // 3. خصم الكميات من المخزون في ProductModel
            const bulkOps = cart.items.map((item) => ({
                updateOne: {
                    filter: { _id: item.product },
                    update: { $inc: { stock: -item.quantity } },
                },
            }));
            await ProductModel.bulkWrite(bulkOps);

            // 4. تفريغ السلة وتصفير الكوبون
            cart.items = [];
            cart.coupon = undefined;
            await cart.save();
        }
    }

    res.status(200).json({ received: true });
});