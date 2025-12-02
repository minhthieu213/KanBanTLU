import { cardModel } from "~/models/cardModel"
import { columnModel } from "~/models/columnModel"
import { CloudinaryProvider } from "~/providers/CloudinaryProvider"
import ApiError from "~/utils/apiError"
import { StatusCodes } from "http-status-codes"
import { ObjectId } from "mongodb"

const getDetails = async (cardId) => {
    try {
        const card = await cardModel.findOneById(cardId)
        if (!card) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Card not found')
        }
        return card
    } catch (error) {
        throw error
    }
}

const createNew = async (reqBody) => {
    try {
        const newCard = {
            ...reqBody
        }
        const createdCard = await cardModel.createNew(newCard)
        const getNewCard = await cardModel.findOneById(createdCard.insertedId)
        if(getNewCard){
            //Cap nhat mang orderIds
            await columnModel.pushCardOrderIds(getNewCard)
        }

        return getNewCard
    } catch (error) {
        throw error
    }
}

const update = async (cardId, cardCoverFile , userInfo, reqBody) => {
    try {
        const updateData = {
            ...reqBody,
            updatedAt: Date.now()
        }
        let updatedCard = {}
        if(cardCoverFile){
            const uploadResult = await CloudinaryProvider.streamUpload(cardCoverFile.buffer, 'card-covers')
            updatedCard = await cardModel.update(cardId, {
                cover: uploadResult.secure_url
            })
        }else if(updateData.commentToAdd){
            const commentData = {
                ...updateData.commentToAdd,
                commentedAt: Date.now(),
                userInfo: userInfo._id,
                userEmail: userInfo.email
            }
            // unshift them vao dau mang nguoc lai push
            updatedCard = await cardModel.unshiftNewComment(cardId, commentData)
        }else if(updateData.incomingMemberInfo){
            // them, xoa thanh vien trong card
            updatedCard = await cardModel.updateMembers(cardId, updateData.incomingMemberInfo)
        }
        else{
            updatedCard = await cardModel.update(cardId, updateData)
        }
        return updatedCard
    } catch (error) {
        throw error
    }
}

const uploadAttachment = async (cardId, attachmentFile) => {
    try {
        if (!attachmentFile) {
            throw new ApiError(StatusCodes.BAD_REQUEST, 'Attachment file is required!')
        }
        const targetCard = await cardModel.findOneById(cardId)
        if (!targetCard) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Card not found')
        }

        const uploadResult = await CloudinaryProvider.streamUpload(attachmentFile.buffer, 'card-attachments')
        const attachmentData = {
            url: uploadResult.secure_url,
            name: attachmentFile.originalname || uploadResult.original_filename,
            type: attachmentFile.mimetype || uploadResult.resource_type,
            createdAt: Date.now()
        }

        const updatedCard = await cardModel.pushAttachment(cardId, attachmentData)
        return updatedCard
    } catch (error) {
        throw error
    }
}

const addAttachmentLink = async (cardId, linkData) => {
    try {
        const targetCard = await cardModel.findOneById(cardId)
        if (!targetCard) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Card not found')
        }
        const attachmentData = {
            url: linkData.url,
            name: linkData.name || linkData.url,
            type: 'link',
            createdAt: Date.now()
        }
        const updatedCard = await cardModel.pushAttachment(cardId, attachmentData)
        return updatedCard
    } catch (error) {
        throw error
    }
}

const removeAttachment = async (cardId, attachmentId, attachmentUrl) => {
    try {
        const targetCard = await cardModel.findOneById(cardId)
        if (!targetCard) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Card not found')
        }
        let matchCondition = {}
        if (attachmentId && ObjectId.isValid(attachmentId)) {
            matchCondition = { _id: new ObjectId(attachmentId) }
        } else if (attachmentUrl) {
            matchCondition = { url: attachmentUrl }
        } else {
            throw new ApiError(StatusCodes.BAD_REQUEST, 'Attachment identifier is invalid!')
        }
        const updatedCard = await cardModel.removeAttachment(cardId, matchCondition)
        return updatedCard
    } catch (error) {
        throw error
    }
}

const deleteOne = async (cardId) => {
    try {
        const targetCard = await cardModel.findOneById(cardId)
        if (!targetCard) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Card not found')
        }

        await cardModel.deleteOneById(cardId)
        return { deleteResult: 'Card deleted successfully!' }
    } catch (error) {
        throw error
    }
}

export const cardService = {
    getDetails,
    createNew,
    update,
    uploadAttachment,
    addAttachmentLink,
    removeAttachment,
    deleteOne
}