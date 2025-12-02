import { slugify } from "~/utils/formatter"
import { boardModel } from "~/models/boardModel"
import ApiError from "~/utils/apiError"
import { StatusCodes } from "http-status-codes"
import { cloneDeep } from "lodash"
import { columnModel } from "~/models/columnModel"
import { cardModel } from "~/models/cardModel"
import { DEFAULT_PAGE, DEFAULT_ITEMS_PER_PAGE } from "~/utils/constants"
import { CloudinaryProvider } from "~/providers/CloudinaryProvider"

const createNew = async (userId, reqBody) => {
    try {
        const newBoard = {
            ...reqBody,
            slug: slugify(reqBody.title)
        }
        const createdBoard = await boardModel.createNew(userId, newBoard)
        const getNewBoard = await boardModel.findOneById(createdBoard.insertedId)
        return getNewBoard
    } catch (error) {
        throw error
    }
}

const getDetails = async (userId, boardId) => {
    try {
        const board = await boardModel.getDetails(userId, boardId)
        if(!board){
            throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found')
        }
        const resBoard = cloneDeep(board)
        resBoard.columns.forEach(column => {
            column.cards = resBoard.cards.filter(card => card.columnId.equals(column._id))
            // column.cards = resBoard.cards.filter(card => card.columnId.toString() === column._id.toString())
        })

        delete resBoard.cards

        return resBoard
    } catch (error) {
        throw error
    }
}

const update = async (userId, boardId, reqBody) => {
    try {
        const board = await boardModel.findOneById(boardId)
        if (!board) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found')
        }

        const isOwner = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(userId) : ownerId.toString() === userId.toString()
        )
        const isMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(userId) : memberId.toString() === userId.toString()
        )

        // Nếu có thay đổi ownerIds, cần kiểm tra quyền
        if (reqBody.ownerIds) {
            // Kiểm tra quyền: chỉ ownerIds mới có thể thay đổi ownerIds trong board PRIVATE
            // Trong board PUBLIC, tất cả member đều có thể thay đổi ownerIds
            if (board.type === 'private' && !isOwner) {
                throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! Only board admins can change admin permissions in private boards.')
            }

            if (board.type === 'public' && !isOwner && !isMember) {
                throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! You must be a member or admin of this board to change permissions.')
            }
        }

        // Nếu có thay đổi type, cần kiểm tra quyền
        if (reqBody.type && reqBody.type !== board.type) {
            // Lưu ý: Người tạo board LUÔN là admin (owner), bất kể board là public hay private
            // Board PRIVATE: chỉ admin (người tạo luôn là admin) mới có thể thay đổi type
            // Board PUBLIC: admin (người tạo luôn là admin) và member đều có thể thay đổi type
            if (board.type === 'private' && !isOwner) {
                throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! Only board admins can change board type in private boards.')
            }

            if (board.type === 'public' && !isOwner && !isMember) {
                throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! You must be a member or admin of this board to change board type.')
            }
        }

        const updateData = {
            ...reqBody,
            updatedAt: Date.now()
        }
        await boardModel.update(boardId, updateData)
        // Sau khi update, cần lấy lại board với đầy đủ thông tin (owners, members, columns, cards)
        // Sử dụng getDetails để đảm bảo format đúng và có đầy đủ thông tin
        const updatedBoard = await getDetails(userId, boardId)
        return updatedBoard
    } catch (error) {
        throw error
    }
}

const moveCardToDifferentColumn = async (reqBody) => {
    try {
        //Khi keo card giua 2 column khac nhau
        //B1: Cap nhat column ban dau (xoa _id card ban dau ra khoi mang)
        await columnModel.update(reqBody.prevColumnId, {
            cardOrderIds: reqBody.prevCardOrderIds,
            updatedAt: Date.now()
         })

        //B2: Cap nhat cardOrderIds cua column dich duoc keo den
        await columnModel.update(reqBody.nextColumnId, {
            cardOrderIds: reqBody.nextCardOrderIds,
            updatedAt: Date.now()
         })

        //B3: Cap nhat lai columnId cho card da keo
        await cardModel.update(reqBody.currentCardId, {
            columnId: reqBody.nextColumnId
        })

        return { updateResult: 'Successfully!' }
    } catch (error) {
        throw error
    }
}

const getBoards = async (userId, page, itemsPerPage, queryFilter) => {
    try {
        const currentPage = page ? parseInt(page, 10) : DEFAULT_PAGE
        const currentItemsPerPage = itemsPerPage ? parseInt(itemsPerPage, 10) : DEFAULT_ITEMS_PER_PAGE

        const results = await boardModel.getBoards(userId, currentPage, currentItemsPerPage, queryFilter)
        return results
    } catch (error) {
        throw error
    }
}

const updateCover = async (boardId, boardCoverFile) => {
    try {
        if (!boardCoverFile) {
            throw new ApiError(StatusCodes.BAD_REQUEST, 'Board cover file is required!')
        }

        const uploadResult = await CloudinaryProvider.streamUpload(boardCoverFile.buffer, 'board-covers')
        const updatedBoard = await boardModel.update(boardId, {
            cover: uploadResult.secure_url,
            updatedAt: Date.now()
        })
        return updatedBoard
    } catch (error) {
        throw error
    }
}

const deleteBoard = async (userId, boardId) => {
    try {
        const board = await boardModel.findOneById(boardId)
        if (!board) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found')
        }

        const isAdmin = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(userId) : ownerId.toString() === userId.toString()
        )
        const isMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(userId) : memberId.toString() === userId.toString()
        )

        // Board PRIVATE: chỉ admin mới có thể xóa
        // Board PUBLIC: admin và member đều có thể xóa
        if (board.type === 'private' && !isAdmin) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! Only board admins can delete private boards.')
        }

        if (board.type === 'public' && !isAdmin && !isMember) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! You must be a member or admin of this board to delete it.')
        }

        await boardModel.update(boardId, { _destroy: true, updatedAt: Date.now() })
        return { deleteResult: 'Board deleted successfully!' }
    } catch (error) {
        throw error
    }
}

const addOwner = async (userId, boardId, targetUserId) => {
    try {
        const board = await boardModel.findOneById(boardId)
        if (!board) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found')
        }

        // Kiểm tra quyền: chỉ ownerIds mới có thể thêm owner trong board PRIVATE
        // Trong board PUBLIC, tất cả member đều có thể thêm owner
        const isOwner = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(userId) : ownerId.toString() === userId.toString()
        )
        const isMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(userId) : memberId.toString() === userId.toString()
        )

        if (board.type === 'private' && !isOwner) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! Only board admins can assign admin permissions in private boards.')
        }

        if (board.type === 'public' && !isOwner && !isMember) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! You must be a member or admin of this board.')
        }

        // Kiểm tra xem targetUserId đã là owner chưa
        const isAlreadyOwner = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(targetUserId) : ownerId.toString() === targetUserId.toString()
        )
        if (isAlreadyOwner) {
            throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'User is already an admin of this board.')
        }

        // Kiểm tra xem targetUserId có phải là member không, nếu có thì xóa khỏi memberIds
        const isTargetMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(targetUserId) : memberId.toString() === targetUserId.toString()
        )
        if (isTargetMember) {
            await boardModel.pullMemberIds(boardId, targetUserId)
        }

        const updatedBoard = await boardModel.pushOwnerIds(boardId, targetUserId)
        return updatedBoard
    } catch (error) {
        throw error
    }
}

const removeOwner = async (userId, boardId, targetUserId) => {
    try {
        const board = await boardModel.findOneById(boardId)
        if (!board) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found')
        }

        // Kiểm tra quyền: chỉ ownerIds mới có thể xóa owner trong board PRIVATE
        // Trong board PUBLIC, tất cả member đều có thể xóa owner
        const isOwner = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(userId) : ownerId.toString() === userId.toString()
        )
        const isMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(userId) : memberId.toString() === userId.toString()
        )

        if (board.type === 'private' && !isOwner) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! Only board admins can remove admin permissions in private boards.')
        }

        if (board.type === 'public' && !isOwner && !isMember) {
            throw new ApiError(StatusCodes.FORBIDDEN, 'Permission denied! You must be a member or admin of this board.')
        }

        // Không cho phép xóa chính mình nếu là owner duy nhất
        const ownerCount = board.ownerIds?.length || 0
        if (ownerCount === 1 && (targetUserId.toString() === userId.toString())) {
            throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Cannot remove the last admin of the board.')
        }

        // Kiểm tra xem targetUserId có phải là owner không
        const isTargetOwner = board.ownerIds?.some(ownerId =>
            ownerId.equals ? ownerId.equals(targetUserId) : ownerId.toString() === targetUserId.toString()
        )
        if (!isTargetOwner) {
            throw new ApiError(StatusCodes.NOT_FOUND, 'User is not an admin of this board.')
        }

        const updatedBoard = await boardModel.pullOwnerIds(boardId, targetUserId)
        // Thêm vào memberIds nếu chưa có
        const isTargetMember = board.memberIds?.some(memberId =>
            memberId.equals ? memberId.equals(targetUserId) : memberId.toString() === targetUserId.toString()
        )
        if (!isTargetMember) {
            await boardModel.pushMemberIds(boardId, targetUserId)
        }

        return updatedBoard
    } catch (error) {
        throw error
    }
}

export const boardService = {
    createNew,
    getDetails,
    update,
    moveCardToDifferentColumn,
    getBoards,
    updateCover,
    deleteBoard,
    addOwner,
    removeOwner
}