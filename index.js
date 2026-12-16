import express from 'express'
import dotenv from 'dotenv'
import cookieParser from 'cookie-parser'
import { mongooseConnect } from './DB/mongoose.js'
import dns from 'dns'
import { notFound, globalErrorHandler } from './middleware/errorHandler.js'
import userRouter from './routes/userRoutes.js'
import authRouter from './routes/authRoutes.js'
import productRouter from './routes/productRoutes.js'
import cartRouter from './routes/cartRoutes.js';
import wishlistRouter from './routes/wishlistRoutes.js';
import { stripeWebhook } from './controllers/orderController.js'
import adminOrderRouter from './routes/adminOrderRoutes.js';
import orderRouter from './routes/orderRoutes.js';

dns.setServers(["8.8.8.8", "8.8.4.4"]);
dotenv.config();

const port = process.env.PORT || 5000
const app = express()

// موقع Stripe ما يقدرش يوصل لـ localhost لوحده.
app.post("/orders/webhook", express.raw({ type: "application/json" }), stripeWebhook);

app.use(express.json())
app.use(cookieParser())
mongooseConnect()

app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/products', productRouter);
app.use("/carts", cartRouter);
app.use("/wishlists", wishlistRouter);
app.use("/orders/admin", adminOrderRouter);
app.use("/orders", orderRouter);

app.use(notFound);
app.use(globalErrorHandler);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});