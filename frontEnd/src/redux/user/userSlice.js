import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authorizedAxiosInstance from '~/utils/authorizeAxios'
import { API_ROOT } from "~/utils/constant"
import { toast } from 'react-toastify'

const initialState = {
  currentUser: null
}

export const loginUserAPI = createAsyncThunk(
    'user/loginUserAPI',
    async (data) => {
        const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/users/login`, data)
        return response.data
    }
)

export const updateUserAPI = createAsyncThunk(
    'user/updateUserAPI',
    async (data) => {
        const response = await authorizedAxiosInstance.post(`${API_ROOT}/v1/users/update`, data)
        return response.data
    }
)

export const logoutUserAPI = createAsyncThunk(
    'user/logoutUserAPI',
    async (showSuccessMessage = true) => {
        const response = await authorizedAxiosInstance.delete(`${API_ROOT}/v1/users/logout`)
        if(showSuccessMessage){
          toast.success('Logged out successfully!')
        }
        return response.data
    }
)

export const userSlice = createSlice({
  name: 'user',
  initialState,
  // Noi xu ly du lieu dong bo
  reducers: {},
  // Noi xu ly du lieu bat dong boi
  extraReducers: (builder) => {
    builder.addCase(loginUserAPI.fulfilled, (state, action) => {
        // action.payload chinh la cai response.data
        let user = action.payload


        state.currentUser= user
    })
    builder.addCase(logoutUserAPI.fulfilled, (state) => {
      state.currentUser = null
    })
    builder.addCase(updateUserAPI.fulfilled, (state, action) => {
      const user = action.payload
      state.currentUser = user
    })
  }
})


// export const {} = userSlice.actions


export const selectCurrentUser = (state) => {
    return state.user.currentUser
}

export const userReducer = userSlice.reducer