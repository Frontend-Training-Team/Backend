import { CartModel } from "../models/cartModel.js";
import ProductModel from "../models/productModel.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import asyncHandler from "../utils/asyncHandler.js";

const getUserId = (req) => {
  if (!req.user?._id) {
    throw new CreateAppError("User identifier is required", 401);
  }
  return req.user._id;
};

const findProductOrThrow = async (productId) => {
  const product = await ProductModel.findById(productId);
  if (!product) {
    throw new CreateAppError("Product not found", 404);
  }
  if (product.isActive === false) {
    throw new CreateAppError("Product not found or unavailable", 404);
  }
  return product;
};

const getItemProductId = (item) =>
  item.product?._id?.toString() || item.product?.toString();

const getProductImage = (product) => product.images?.[0]?.url || "";

const getCurrentPrice = (product) =>
  product.discountPrice > 0 ? product.discountPrice : product.price;

const sendCartResponse = (res, cart, message) => {
  const cartData = cart.toObject({ virtuals: true });

  return res.status(200).json({
    success: true,
    ...(message ? { message } : {}),
    itemCount: cartData.itemCount,
    subtotal: cartData.subtotal,
    discountAmount: cartData.discountAmount,
    total: cartData.total,
    coupon: cartData.coupon?.code || null,
    items: cartData.items,
  });
};

export const getMyCart = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const cart = await CartModel.findOne({ user: userId });

  if (cart) {
    let hasChanges = false;
    const syncedItems = await Promise.all(
      cart.items.map(async (item) => {
        const product = await ProductModel.findById(getItemProductId(item));

        if (!product || product.isActive === false || product.stock === 0) {
          hasChanges = true;
          return null;
        }

        if (item.quantity > product.stock) {
          item.quantity = product.stock;
          hasChanges = true;
        }

        const name = product.name;
        const image = getProductImage(product);
        const price = getCurrentPrice(product);

        if (item.name !== name || item.image !== image || item.price !== price) {
          item.name = name;
          item.image = image;
          item.price = price;
          hasChanges = true;
        }

        return item;
      })
    );

    if (hasChanges) {
      cart.items = syncedItems.filter(Boolean);
      await cart.save();
    }

    return sendCartResponse(res, cart);
  }

  return res.status(200).json({
    success: true,
    itemCount: 0,
    subtotal: 0,
    discountAmount: 0,
    total: 0,
    coupon: null,
    items: [],
  });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { productId, quantity } = req.body;
  const product = await findProductOrThrow(productId);
  let cart = await CartModel.findOne({ user: userId });
  const existingItem = cart?.items.find(
    (item) => getItemProductId(item) === productId
  );
  const requestedQuantity = (existingItem?.quantity || 0) + quantity;

  if (requestedQuantity > product.stock) {
    throw new CreateAppError("Requested quantity exceeds available stock", 400);
  }

  const itemData = {
    product: product._id,
    name: product.name,
    image: getProductImage(product),
    price: getCurrentPrice(product),
  };

  if (!cart) {
    cart = await CartModel.create({
      user: userId,
      items: [{ ...itemData, quantity }],
    });
  } else {
    if (existingItem) {
      existingItem.quantity = requestedQuantity;
      existingItem.name = itemData.name;
      existingItem.image = itemData.image;
      existingItem.price = itemData.price;
    } else {
      cart.items.push({ ...itemData, quantity });
    }
    await cart.save();
  }

  return sendCartResponse(res, cart, "Item added to cart successfully");
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { productId, quantity } = req.body;
  const cart = await CartModel.findOne({ user: userId });

  if (!cart) {
    throw new CreateAppError("Cart not found", 404);
  }

  const cartItem = cart.items.find(
    (item) => getItemProductId(item) === productId
  );
  if (!cartItem) {
    throw new CreateAppError("Item not found in cart", 404);
  }

  const product = await findProductOrThrow(productId);
  if (quantity > product.stock) {
    throw new CreateAppError("Requested quantity exceeds available stock", 400);
  }

  cartItem.quantity = quantity;
  cartItem.name = product.name;
  cartItem.image = getProductImage(product);
  cartItem.price = getCurrentPrice(product);
  await cart.save();

  return sendCartResponse(res, cart, "Cart item quantity updated successfully");
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { productId } = req.params;
  const cart = await CartModel.findOne({ user: userId });

  if (!cart) {
    throw new CreateAppError("Cart not found", 404);
  }

  const itemIndex = cart.items.findIndex(
    (item) => getItemProductId(item) === productId
  );
  if (itemIndex === -1) {
    throw new CreateAppError("Item not found in cart", 404);
  }

  cart.items.splice(itemIndex, 1);
  await cart.save();

  return sendCartResponse(res, cart, "Item removed from cart successfully");
});

export const clearCart = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  await CartModel.findOneAndUpdate(
    { user: userId },
    { $set: { items: [] }, $unset: { coupon: 1 } },
    { new: true }
  );

  return res.status(200).json({
    success: true,
    message: "Cart cleared successfully",
  });
});
