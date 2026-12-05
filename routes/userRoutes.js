import { Router } from 'express';
import { registerSchema, loginSchema } from '../validation/authValidation.js';
import { validateRequest } from '../middleware/validationMiddleware.js';

const router = Router();

router.post('/register', validateRequest({ body: registerSchema }), async (req, res) => {

  res.json({ message: "User registered successfully!" });
});


router.post('/login', validateRequest({ body: loginSchema }), async (req, res) => {

  res.json({ message: "User logged in successfully!" });
});

export default router;