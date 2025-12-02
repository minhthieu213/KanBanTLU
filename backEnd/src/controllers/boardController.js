import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/apiError'
import { boardService } from '~/services/boardService'

const createNew = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id

        const createdBoard = await boardService.createNew(userId, req.body)
        res.status(StatusCodes.CREATED).json(createdBoard)
    } catch (error) {
        next(error)
    }
}

const getDetails = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const boardId = req.params.id
        const board = await boardService.getDetails(userId, boardId)
        res.status(StatusCodes.OK).json(board)
    } catch (error) {
        next(error)
    }
}

const update = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const boardId = req.params.id
        const updatedBoard = await boardService.update(userId, boardId, req.body)
        res.status(StatusCodes.OK).json(updatedBoard)
    } catch (error) {
        next(error)
    }
}

const updateCover = async (req, res, next) => {
    try {
        const boardId = req.params.id
        const updatedBoard = await boardService.updateCover(boardId, req.file)
        res.status(StatusCodes.OK).json(updatedBoard)
    } catch (error) {
        next(error)
    }
}

const moveCardToDifferentColumn = async (req, res, next) => {
    try {
        const result = await boardService.moveCardToDifferentColumn(req.body)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

const getBoards = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const{ page, itemsPerPage, q } = req.query
        const queryFilter = q
        const results = await boardService.getBoards(userId, page, itemsPerPage, queryFilter)
        res.status(StatusCodes.OK).json(results)
    } catch (error) {
        next(error)
    }
}

const deleteBoard = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const boardId = req.params.id
        const result = await boardService.deleteBoard(userId, boardId)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

const addOwner = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const boardId = req.params.id
        const { targetUserId } = req.body
        const result = await boardService.addOwner(userId, boardId, targetUserId)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

const removeOwner = async (req, res, next) => {
    try {
        const userId = req.jwtDecoded._id
        const boardId = req.params.id
        const { targetUserId } = req.body
        const result = await boardService.removeOwner(userId, boardId, targetUserId)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

export const boardController = {
    createNew,
    getDetails,
    update,
    updateCover,
    moveCardToDifferentColumn,
    getBoards,
    deleteBoard,
    addOwner,
    removeOwner
} 