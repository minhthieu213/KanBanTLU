import Joi from 'joi'
import { ObjectId, ReturnDocument } from 'mongodb'
import { GET_DB } from '~/config/mongodb'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validators'
import { BOARD_TYPES } from '~/utils/constants'
import { columnModel } from './columnModel'
import { cardModel } from './cardModel'
import { pagingSkipValue } from '~/utils/algorithms'
import { userModel } from './userModel'

const BOARD_COLLECTION_NAME = 'boards'
const BOARD_COLLECTION_SCHEMA = Joi.object({
    title: Joi.string().required().min(3).max(50).trim().strict(),
    slug: Joi.string().required().min(3).trim().strict(),
    description: Joi.string().required().min(3).max(256).trim().strict(),
    // URL cover (tùy chọn) cho board
    cover: Joi.string().uri().trim().strict().allow(null, ''),
    columnOrderIds: Joi.array().items(Joi.string().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)).default([]),
    // ownerIds đóng vai trò là danh sách quản trị viên (admins) của board
    ownerIds: Joi.array().items(Joi.string().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)).default([]),
    memberIds: Joi.array().items(Joi.string().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)).default([]),
    createdAt: Joi.date().timestamp('javascript').default(Date.now),
    updateAt: Joi.date().timestamp('javascript').default(null),
    _destroy: Joi.boolean().default(false),
    type: Joi.string().valid(BOARD_TYPES.PUBLIC, BOARD_TYPES.PRIVATE).required()
})

const INVALID_UPDATE_FIELDS = ['_id', 'createdAt']

const validateBeforeCreate = async (data) => {
    return await BOARD_COLLECTION_SCHEMA.validateAsync(data, {abortEarly: false})
}

const createNew = async (userId, data) => {
    try {
        const validData = await validateBeforeCreate(data)
        // Người tạo board LUÔN được thêm vào ownerIds (là admin), bất kể board là public hay private
        const newBoardToAdd = {
            ...validData,
            ownerIds: [new ObjectId(userId)]
        }
        const createdBoard = await GET_DB().collection(BOARD_COLLECTION_NAME).insertOne(newBoardToAdd)
        return createdBoard
    } catch (error) {
        throw new Error(error)
    }
}

const findOneById = async (id) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOne({
            _id: new ObjectId(id)
        })
        return result
    } catch (error) {
        throw new Error(error)
    }
}

const getDetails = async (userId, boardId) => {
    try {
        const queryConditions = [
            { _id: new ObjectId(boardId)},
            { _destroy: false },
            {
                $or: [
                    { ownerIds: { $all: [new ObjectId(userId)] } },
                    { memberIds: { $all: [new ObjectId(userId)] } }
                ]
            }
        ]

        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).aggregate([
            { $match: { $and: queryConditions }},
            { $lookup: {
                from: columnModel.COLUMN_COLLECTION_NAME,
                localField: '_id',
                foreignField: 'boardId',
                as: 'columns'
            }},
            { $lookup: {
                from: cardModel.CARD_COLLECTION_NAME,
                localField: '_id',
                foreignField: 'boardId',
                as: 'cards'
            }},
            { $lookup: {
                from: userModel.USER_COLLECTION_NAME,
                localField: 'ownerIds',
                foreignField: '_id',
                as: 'owners',
                // pipeline chi dinh nhung field k can lay ra 
                pipeline: [{ $project: { 'password': 0, 'verifyToken': 0 }}]
            }},
            {$lookup: {
                from: userModel.USER_COLLECTION_NAME,
                localField: 'memberIds',
                foreignField: '_id',
                as: 'members',
                pipeline: [{ $project: { 'password': 0, 'verifyToken': 0 }}]
            }}
        ]).toArray()
        return result[0] || null
    } catch (error) {
        throw new Error(error)
    }
}

// Them 1 phan tu vao cuoi mang
const pushColumnOrderIds = async (column) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(column.boardId)},
            {$push: {
                columnOrderIds: new ObjectId(column._id)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}

const update = async (boardId, updateData) => {
    try {
        Object.keys(updateData).forEach(fieldName => {
            if(INVALID_UPDATE_FIELDS.includes(fieldName)){
                delete updateData[fieldName]
            }
        })

        // Doi voi nhung du lieu lien quan den ObjectId MongoDb thi phai dua ve lai nhu cu
        if(updateData.columnOrderIds) {
            updateData.columnOrderIds = updateData.columnOrderIds.map(_id => (new ObjectId(_id)))
        }
        if(updateData.ownerIds) {
            updateData.ownerIds = updateData.ownerIds.map(_id => (new ObjectId(_id)))
        }
        if(updateData.memberIds) {
            updateData.memberIds = updateData.memberIds.map(_id => (new ObjectId(_id)))
        }

        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(boardId)},
            {$set: updateData},
            {returnDocument: 'after'}
        )
        return result
    } catch (error) {
        throw new Error(error)
    }
}

// Lay columId ra khoi mang roi xoa khi column bi xoa ra khoi columnOrderIds
const pullColumnOrderIds = async (column) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(column.boardId)},
            {$pull: {
                columnOrderIds: new ObjectId(column._id)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}


const getBoards = async (userId, page, itemsPerPage, queryFilter) => {
    try {
        const queryConditions = [
            { _destroy: false },
            {
                $or: [
                    { ownerIds: { $all: [new ObjectId(userId)] } },
                    { memberIds: { $all: [new ObjectId(userId)] } }
                ]
            }
        ]

        if(queryFilter){
            Object.keys(queryFilter).forEach(key => {
                // Co phan biet chu hoa chu thuong
                // queryConditions.push({ [key]: { $regex: queryFilter[key] } })
                // Khong phan biet
                queryConditions.push({ [key]: { $regex: new RegExp(queryFilter[key], 'i') } })
            })
        }

        const query = await GET_DB().collection(BOARD_COLLECTION_NAME).aggregate(
            [
                { $match: { $and: queryConditions } },
                { $sort: { title: 1 } },
                {
                    $facet: {
                        queryBoards: [
                            { $skip: pagingSkipValue(page, itemsPerPage) },
                            { $limit: itemsPerPage }
                        ],
                        queryTotalBoards: [{ $count: 'countedAllBoard' }]
                    }
                }
            ],
            { collation: { locale: 'en' } }
        ).toArray()

        const res = query[0] || {}
        return {
            boards: res.queryBoards || [],
            totalBoards: res.queryTotalBoards?.[0]?.countedAllBoard || 0
        }
    } catch (error) {
        throw new Error(error)
    }
}

const pushMemberIds = async (boardId, userId) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(boardId)},
            {$push: {
                memberIds: new ObjectId(userId)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}

const pushOwnerIds = async (boardId, userId) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(boardId)},
            {$push: {
                ownerIds: new ObjectId(userId)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}

const pullOwnerIds = async (boardId, userId) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(boardId)},
            {$pull: {
                ownerIds: new ObjectId(userId)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}

const pullMemberIds = async (boardId, userId) => {
    try {
        const result = await GET_DB().collection(BOARD_COLLECTION_NAME).findOneAndUpdate(
            { _id: new ObjectId(boardId)},
            {$pull: {
                memberIds: new ObjectId(userId)
            }},
            {ReturnDocument: 'after'}
        )

        return result
    } catch (error) {
        throw new Error(error)
    }
}


export const boardModel = {
    BOARD_COLLECTION_NAME,
    BOARD_COLLECTION_SCHEMA,
    createNew,
    findOneById,
    getDetails,
    pushColumnOrderIds,
    pullColumnOrderIds,
    update,
    getBoards,
    pushMemberIds,
    pushOwnerIds,
    pullOwnerIds,
    pullMemberIds
}