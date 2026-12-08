import Joi from "joi";

const addUserSchema = Joi.object({
    username: Joi.string().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    phone: Joi.string().allow(""),
});

const updateUserSchema = Joi.object({
    username: Joi.string().min(3).max(30),
    phone: Joi.string().allow(""),
    avatar: Joi.string().uri(),
}).min(1);

const idParamSchema = Joi.object({
    id: Joi.string().hex().length(24).required(),
});

export { addUserSchema, updateUserSchema, idParamSchema };