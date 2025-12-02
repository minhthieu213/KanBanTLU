import authorizedAxiosInstance from "~/utils/authorizeAxios"
import { API_ROOT } from "~/utils/constant"
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// Boards
export const fetchBoardsAPI = async (searchPath) => {
    const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/boards/${searchPath}`)
    return response.data
}

export const createNewBoardAPI = async (data) => {
    const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/boards`, data)
    toast.success('Board created successfully')
    return response.data
}


export const updateBoardDetailsAPI = async (boardId, updateData) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/boards/${boardId}`, updateData)
    return response.data
}

export const updateBoardCoverAPI = async (boardId, file) => {
    const formData = new FormData()
    formData.append('boardCover', file)
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/boards/${boardId}/cover`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
}

export const deleteBoardAPI = async (boardId) => {
    const response = await authorizedAxiosInstance.delete(`${API_ROOT}/v1/boards/${boardId}`)
    return response.data
}

// Column
export const createNewColumnAPI = async (newColumnData) => {
    const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/columns`, newColumnData)
    return response.data
}

export const updateColumnDetailsAPI = async (columnId, updateData) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/columns/${columnId}`, updateData)
    return response.data
}

export const deleteColumnAPI = async (columnId) => {
    const response = await authorizedAxiosInstance.delete(`${API_ROOT}/v1/columns/${columnId}`)
    return response.data
}


// Card
export const createNewCardAPI = async (newCardData) => {
    const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/cards`, newCardData)
    return response.data
}

export const moveCardToDifferentColumnAPI = async (updateData) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/boards/supports/moving_card`, updateData)
    return response.data
}

//User
export const registerUserAPI = async (data) => {
    const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/users/register`, data)
    toast.success('Account created successfully! Please check and verify your account before logging in!', {theme: 'colored'})
    return response.data
}

export const verifyUserAPI = async (data) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/users/verify`, data)
    toast.success('Account verified successfully! Now you can login to enjoy our services! Have a good day!', {theme: 'colored'})
    return response.data
}

export const refreshTokenAPI = async () => {
    const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/users/refresh_token`)
    return response.data
}

export const updateCardDetailsAPI = async (cardId, updateData) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/cards/${cardId}`, updateData)
    return response.data
}

export const deleteCardAPI = async (cardId) => {
    const response = await authorizedAxiosInstance.delete(`${API_ROOT}/v1/cards/${cardId}`)
    return response.data
}

export const uploadCardAttachmentAPI = async (cardId, file) => {
    const formData = new FormData()
    formData.append('cardAttachment', file)
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/cards/${cardId}/attachments/file`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
}

export const uploadCardAttachmentLinkAPI = async (cardId, data) => {
    const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/cards/${cardId}/attachments/link`, data)
    return response.data
}

export const deleteCardAttachmentAPI = async (cardId, attachmentId, data = {}) => {
    const response = await authorizedAxiosInstance.delete(`${API_ROOT}/v1/cards/${cardId}/attachments/${attachmentId}`, { data })
    return response.data
}


export const inviteUserToBoardAPI = async (data) => {
    const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/invitations/board`, data)
    toast.success('User invited to board successfully')
    return response.data
}

export const getCardDetailAPI = async (cardId) => {
    const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/cards/${cardId}`)
    return response.data
}
