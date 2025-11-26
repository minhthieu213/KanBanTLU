import Joi from 'joi'
import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/apiError'
import { EMAIL_RULE, EMAIL_RULE_MESSAGE, PASSWORD_RULE, PASSWORD_RULE_MESSAGE } from '~/utils/validators'

const createNew = async (req, res, next) => {
    const correctCondition = Joi.object({
        email: Joi.string().required().pattern(EMAIL_RULE).message(EMAIL_RULE_MESSAGE),
        password: Joi.string().required().pattern(PASSWORD_RULE).message(PASSWORD_RULE_MESSAGE),
    })
    try {
        await correctCondition.validateAsync(req.body, {abortEarly: false})
        next()
    } catch (error) {
        const errorMessage = new Error(error).message
        const customError = new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, errorMessage)
        next(customError)
    }
}

const verifyAccount = async (req, res, next) => {
    const correctCondition = Joi.object({
        email: Joi.string().required().pattern(EMAIL_RULE).message(EMAIL_RULE_MESSAGE),
        token: Joi.string().required()
    })

    try {
        await correctCondition.validateAsync(req.body, {abortEarly: false})
        next()
    } catch (error){
        next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message))
    }
}

const login = async (req, res, next) => {
    const correctCondition = Joi.object({
        email: Joi.string().required().pattern(EMAIL_RULE).message(EMAIL_RULE_MESSAGE),
        password: Joi.string().required().pattern(PASSWORD_RULE).message(PASSWORD_RULE_MESSAGE),
    })

    try {
        await correctCondition.validateAsync(req.body, {abortEarly: false})
        next()
    } catch (error){
        next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message))
    }
}


const update = async (req, res, next) => {
    // Validate: nếu có new_password thì phải có current_password và ngược lại
    const correctCondition = Joi.object({
        displayName: Joi.string().trim().optional(),
        current_password: Joi.string().optional().pattern(PASSWORD_RULE).message(`current password: ${PASSWORD_RULE_MESSAGE}`),
        new_password: Joi.string().optional().pattern(PASSWORD_RULE).message(`new password: ${PASSWORD_RULE_MESSAGE}`),
        avatar: Joi.any().optional() // Cho phép file upload
    }).custom((value, helpers) => {
        // Nếu có một trong hai password field thì cả hai đều phải có
        if ((value.current_password && !value.new_password) || (!value.current_password && value.new_password)) {
            return helpers.error('any.custom', { message: 'Both current_password and new_password are required when changing password' })
        }
        return value
    })

    try {
        await correctCondition.validateAsync(req.body, {abortEarly: false, allowUnknown: true})
        next()
    } catch (error){
        next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message))
    }
}


export const userValidation = {
    createNew,
    verifyAccount, 
    login,
    update
}