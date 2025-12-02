import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authorizedAxiosInstance from '~/utils/authorizeAxios'
import { API_ROOT } from "~/utils/constant"
import mapOrder from '~/utils/sorts'
import { isEmpty } from 'lodash'
import { generatePlaceholderCard } from "~/utils/formatter"

const initialState = {
  currentActiveBoard: null
}

export const fetchBoardDetailsAPI = createAsyncThunk(
    'activeBoard/fetchBoardDetailsAPI',
    async (boardId) => {
        const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/boards/${boardId}`)
        return response.data
    }
)

export const activeBoardSlice = createSlice({
  name: 'activeBoard',
  initialState,
  // Noi xu ly du lieu dong bo
  reducers: {
    updateCurrentActiveBoard: (state, action) => {
      const Board = action.payload

      state.currentActiveBoard = Board
    },
    updateCardInBoard: (state, action) => {
      const incomingCard = action.payload
      if (!state.currentActiveBoard || !incomingCard) return
      
      const columnIndex = state.currentActiveBoard.columns.findIndex(i => i._id === incomingCard.columnId)
      if (columnIndex !== -1) {
        const column = state.currentActiveBoard.columns[columnIndex]
        const cardIndex = column.cards.findIndex(i => i._id === incomingCard._id)
        if (cardIndex !== -1) {
          // Tạo arrays mới để Immer detect được thay đổi
          const newCards = [...column.cards]
          newCards[cardIndex] = {
            ...incomingCard,
            attachments: incomingCard.attachments ? [...incomingCard.attachments] : [],
            memberIds: incomingCard.memberIds ? [...incomingCard.memberIds] : [],
            comments: incomingCard.comments ? [...incomingCard.comments] : []
          }
          const newColumns = [...state.currentActiveBoard.columns]
          newColumns[columnIndex] = {
            ...column,
            cards: newCards
          }
          state.currentActiveBoard.columns = newColumns
        }
      }
    },
    deleteCardInBoard: (state, action) => {
      const { cardId, columnId } = action.payload
      const column = state.currentActiveBoard.columns.find(c => c._id === columnId)
      if (!column) return
      column.cards = column.cards.filter(c => c._id !== cardId)
      if (Array.isArray(column.cardOrderIds)) {
        column.cardOrderIds = column.cardOrderIds.filter(id => id !== cardId)
      }
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchBoardDetailsAPI.fulfilled, (state, action) => {
        let board = action.payload
        board.FE_allUsers = board.owners.concat(board.members)
        board.columns = mapOrder(board.columns, board.columnOrderIds, '_id')
        // Xu ly keo tha card vao mot column rong
        board.columns.forEach(column => {
            if(isEmpty(column.cards)){
                column.cards = [generatePlaceholderCard(column)]
                column.cardOrderIds= [generatePlaceholderCard(column)._id]
            }else{
                column.cards = mapOrder(column.cards, column .cardOrderIds, '_id')
            }
        })

        state.currentActiveBoard = board
    })
  }
})


export const { updateCurrentActiveBoard, updateCardInBoard, deleteCardInBoard } = activeBoardSlice.actions


export const selectCurrentActiveBoard = (state) => {
    return state.activeBoard.currentActiveBoard
}

// export default activeBoardSlice.reducer
export const activeBoardReducer = activeBoardSlice.reducer