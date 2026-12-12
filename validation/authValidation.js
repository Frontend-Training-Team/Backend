import Joi from 'joi';

const registerSchema = Joi.object({
  username: Joi.string().trim().min(3).max(30).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().min(8).required(),
});

const verifyEmailSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  otp: Joi.string().pattern(/^\d{6}$/).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const changeUserRoleSchema = Joi.object({
  userId: Joi.string().hex().length(24).required().messages({
    "string.hex": "Invalid user ID format",
    "string.length": "User ID must be 24 characters long",
    "any.required": "User ID is required",
  }),
  role: Joi.string().valid("customer", "admin").required().messages({
    "any.only": "Role must be either customer or admin",
    "any.required": "New role is required",
  }),
});

export { registerSchema, verifyEmailSchema, loginSchema, changeUserRoleSchema };