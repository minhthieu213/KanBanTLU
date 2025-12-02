import { StatusCodes } from 'http-status-codes'
import {cardService } from '~/services/cardService'

const getDetails = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const card = await cardService.getDetails(cardId)
        res.status(StatusCodes.OK).json(card)
    } catch (error) {
        next(error)
    }
}

const createNew = async (req, res, next) => {
    try {
        const createdCard = await cardService.createNew(req.body)
        res.status(StatusCodes.CREATED).json(createdCard)
    } catch (error) {
        next(error)
    }
}

const update = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const cardCoverFile = req.file
        const userInfo = req.jwtDecoded
        const updatedCard = await cardService.update(cardId, cardCoverFile, userInfo, req.body)
        res.status(StatusCodes.OK).json(updatedCard)
    } catch (error) {
        next(error)
    }
}

const uploadAttachment = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const updatedCard = await cardService.uploadAttachment(cardId, req.file)
        res.status(StatusCodes.OK).json(updatedCard)
    } catch (error) {
        next(error)
    }
}

const addAttachmentLink = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const updatedCard = await cardService.addAttachmentLink(cardId, req.body)
        res.status(StatusCodes.OK).json(updatedCard)
    } catch (error) {
        next(error)
    }
}

const removeAttachment = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const attachmentId = req.params.attachmentId
        const attachmentUrl = req.body?.url
        const updatedCard = await cardService.removeAttachment(cardId, attachmentId, attachmentUrl)
        res.status(StatusCodes.OK).json(updatedCard)
    } catch (error) {
        next(error)
    }
}

const deleteOne = async (req, res, next) => {
    try {
        const cardId = req.params.id
        const result = await cardService.deleteOne(cardId)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

export const cardController = {
    getDetails,
    createNew,
    update,
    uploadAttachment,
    addAttachmentLink,
    removeAttachment,
    deleteOne
} 