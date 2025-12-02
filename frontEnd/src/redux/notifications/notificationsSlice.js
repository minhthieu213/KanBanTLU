import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authorizedAxiosInstance from '~/utils/authorizeAxios'
import { API_ROOT } from '~/utils/constant'

const initialState = {
  currentNotifications: null
}

export const fetchInvitationsAPI = createAsyncThunk(
    'notifications/fetchInvitationsAPI',
    async () => {
        const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/invitations`)
        return response.data
    }
)

export const updateBoardInvitationsAPI = createAsyncThunk(
    'notifications/updateBoardInvitationsAPI',
    async ({ invitationId, status }) => {
        const response = await authorizedAxiosInstance.put(`${API_ROOT}/v1/invitations/board/${invitationId}`, {status})
        return response.data
    }
)

export const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  // Noi xu ly du lieu dong bo
  reducers: {
    clearCurrentNotifications: (state) => {
      state.currentNotifications = null
    },
    updateCurrentInvitations: (state, action) => {
        state.currentNotifications = action.payload
    },
    addNotification: (state, action) => {
        const incomingNotification = action.payload
        if (!state.currentNotifications) {
          state.currentNotifications = [incomingNotification]
        } else {
          state.currentNotifications.unshift(incomingNotification)
        }
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchInvitationsAPI.fulfilled, (state, action) => {
        let incomingInvitations = action.payload
        state.currentNotifications = Array.isArray(incomingInvitations) ? incomingInvitations.reverse(): []
    })
    builder.addCase(updateBoardInvitationsAPI.fulfilled, (state, action) => {
        let incomingInvitation = action.payload
        const getInvitation = state.currentNotifications.find(i => i._id === incomingInvitation._id)
        getInvitation.boardInvitation = incomingInvitation.boardInvitation
    })
  }
})


export const {
    clearCurrentNotifications,
    updateCurrentInvitations,
    addNotification
 } = notificationSlice.actions


export const selectCurrentNotifications = (state) => {
    return state.notifications.currentNotifications
}

export const notificationReducer = notificationSlice.reducer