import Joi from 'joi';

const registerSchema = Joi.object({
  username: Joi.string().trim().min(3).max(30).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().min(8).max(30).required(),
  phone: Joi.string()
    .trim()
    .pattern(/^(\+20|0)?1[0125]\d{8}$/)
    .optional()
    .allow('', null)
    .messages({
      'string.pattern.base': 'Please provide a valid Egyptian phone number',
    }),
});

const verifyEmailSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  otp: Joi.string().pattern(/^\d{6}$/).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(30).required(),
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

const sendResetOtpSchema = Joi.object({
  email: Joi.string().email().required()
});

const verifyResetOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).pattern(/^\d{6}$/).required(),
  newPassword: Joi.string().min(8).required()
});

export { sendResetOtpSchema, verifyResetOtpSchema, registerSchema, verifyEmailSchema, loginSchema, changeUserRoleSchema };