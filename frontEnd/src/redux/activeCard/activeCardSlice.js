import { createSlice } from "@reduxjs/toolkit"


const initialState = {
    currentActiveCard: null,
}

export const activeCardSlice = createSlice({
    name: 'activeCard',
    initialState,
    reducers: {
        clearCurrentActiveCard: (state) => {
            state.currentActiveCard = null
        },

        updateCurrentActiveCard: (state, action) => {
            const fullCard = action.payload
            if (!fullCard) return

            // Tạo object mới hoàn toàn với arrays mới để React detect được thay đổi
            state.currentActiveCard = {
                ...fullCard,
                attachments: fullCard.attachments ? [...fullCard.attachments] : [],
                memberIds: fullCard.memberIds ? [...fullCard.memberIds] : [],
                comments: fullCard.comments ? [...fullCard.comments] : []
            }
        }
    },
    extraReducers: (builder) => {}
})

export const { clearCurrentActiveCard, updateCurrentActiveCard } = activeCardSlice.actions

export const selectCurrentActiveCard = (state) => {
    return state.activeCard.currentActiveCard
}

export const activeCardReducer = activeCardSlice.reducer