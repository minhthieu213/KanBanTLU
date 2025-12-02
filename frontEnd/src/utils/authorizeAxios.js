import axios from "axios"
import { toast } from 'react-toastify'
import { interceptorLoadingElements } from "./formatter"
import { refreshTokenAPI } from "~/apis"
import { logoutUserAPI } from "~/redux/user/userSlice"


let axiosReduxStore
export const injectStore = mainStore => {
  axiosReduxStore = mainStore
}
let authorizedAxiosInstance = axios.create()

//Thoi gian cho toi da cua 1 request la : 10 p
authorizedAxiosInstance.defaults.timeout = 1000 * 60 * 10

authorizedAxiosInstance.defaults.withCredentials = true


// Bo danh chan giua moi request

// request interceptor
authorizedAxiosInstance.interceptors.request.use( (config) => {
    interceptorLoadingElements(true)
    return config
  }, (error) => {
    // Do something with request error
    return Promise.reject(error)
  })

let refreshTokenPromise = null

// response interceptor
authorizedAxiosInstance.interceptors.response.use( (response) => {
    // Any status code that lie within the range of 2xx cause this function to trigger
    interceptorLoadingElements(false)
    return response
  }, (error) => {
    // Any status codes that falls outside the range of 2xx cause this function to trigger

    interceptorLoadingElements(false)

    if(error?.response?.status === 401){
      axiosReduxStore.dispatch(logoutUserAPI(false))
    }

    const originalRequest = error.config
    if(error.response?.status === 410 && ! originalRequest._retry){
      originalRequest._retry = true
      if(!refreshTokenPromise){
        refreshTokenPromise = refreshTokenAPI()
        .then(data => {
          return data?.accessToken
        })
        .catch(() => {
          axiosReduxStore.dispatch(logoutUserAPI(false))
        })
        .finally(() => {
          refreshTokenPromise = null
        })
      }

      // eslint-disable-next-line no-unused-vars
      return refreshTokenPromise.then(accessToken => {
        return authorizedAxiosInstance(originalRequest)
      }).catch(error => {
        return Promise.reject(error)
      })
    }

    let errorMessage = error.message
    if(error.response?.data?.message){
        errorMessage = error.response?.data?.message
    }

    // Dung toastify hien thi loi ra man hinh tru ma 410 - GONE phuc vu viec refresh token
    if(error?.response?.status !== 410){
        toast.error(errorMessage)
    }
    return Promise.reject(error)
  })

export default authorizedAxiosInstance