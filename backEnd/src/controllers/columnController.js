import { StatusCodes } from 'http-status-codes'
import { columnService } from '~/services/columnService'

const createNew = async (req, res, next) => {
    try {
        const createdColumn = await columnService.createNew(req.body)
        res.status(StatusCodes.CREATED).json(createdColumn)
    } catch (error) {
        next(error)
    }
}

const update = async (req, res, next) => {
    try {
        const columnId = req.params.id
        const updatedColumn = await columnService.update(columnId, req.body)
        res.status(StatusCodes.OK).json(updatedColumn)
    } catch (error) {
        next(error)
    }
}


const deleteColumn = async (req, res, next) => {
    try {
        const columnId = req.params.id
        const userId = req.jwtDecoded._id
        const result = await columnService.deleteColumn(columnId, userId)
        res.status(StatusCodes.OK).json(result)
    } catch (error) {
        next(error)
    }
}

export const columnController = {
    createNew,
    update,
    deleteColumn
}