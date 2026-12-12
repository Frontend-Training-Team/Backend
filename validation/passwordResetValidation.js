import Joi from 'joi';

const sendResetOtpSchema = Joi.object({
  email: Joi.string().email().required()
});

const verifyResetOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).pattern(/^\d{6}$/).required(),
  newPassword: Joi.string().min(8).required()
});

export { sendResetOtpSchema, verifyResetOtpSchema };