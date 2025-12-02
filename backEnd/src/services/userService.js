import { userModel } from "~/models/userModel"
import ApiError from "~/utils/apiError"
import { StatusCodes } from "http-status-codes"
import bcryptjs from "bcryptjs"
import {v4 as uuidv4} from "uuid"
import { pickUser } from "~/utils/formatter"
import {env} from '~/config/environment'
import {JwtProvider} from '~/providers/JwtProvider'
import { ResendProvider } from "~/providers/ResendProvider"
import { CloudinaryProvider } from "~/providers/CloudinaryProvider"

const createNew = async (reqBody) => {
    try {
        // Kiem tra email da ton tai trong he thong chua
        const existUser = await userModel.findOneByEmail(reqBody.email)
        if (existUser){
            throw new ApiError(StatusCodes.CONFLICT, 'Email already exist!')
        }
        // Tao data de luu vao db
        // Neu email abc@gmail.com thi se lay duoc la abc
        const nameFromEmail = reqBody.email.split('@')[0]
        const newUser = {
            email: reqBody.email,
            password: bcryptjs.hashSync(reqBody.password, 8),
            username: nameFromEmail,
            displayName: nameFromEmail,
            verifyToken: uuidv4()
        }
        const createdUser = await userModel.createNew(newUser)
        const getNewUser = await userModel.findOneById(createdUser.insertedId)

        // Gui email xac thuc
        const verifycationLink = `http://localhost:5173/account/verification?email=${getNewUser.email}&token=${getNewUser.verifyToken}`
        const customSubject = 'Please verify your email before using our services!'
        const htmlContent = `
        <h3>Here is your verifycation link:</h3>
        <h3>${verifycationLink}</h3>
        <h3>Sincerely,<br/> Minh Thieu </h3>
        `

        await ResendProvider.sendEmail(getNewUser.email, customSubject, htmlContent)

        // return tra ve du lieu phia controller
        return pickUser(getNewUser)
    } catch (error) { throw error }
}

const verifyAccount = async (reqBody) => {
    try {
    const existUser = await userModel.findOneByEmail(reqBody.email)
    if (!existUser) throw new ApiError(StatusCodes.NOT_FOUND, 'Email not found!')
    if(existUser.isActive) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Your account is already active!')
    if(reqBody.token !== existUser.verifyToken)
        throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Token is invalid!')

    const updateData = {
        isActive: true,
        verifyToken: null
    }
    const updatedUser = await userModel.update(existUser._id, updateData)
    return pickUser(updatedUser)
    } catch (error) { throw error}
}

const login = async (reqBody) => {
    try {
    const existUser = await userModel.findOneByEmail(reqBody.email)
    if (!existUser) throw new ApiError(StatusCodes.NOT_FOUND, 'Account not found!')
    if(!existUser.isActive) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Your account is not active!')
    if(!bcryptjs.compareSync(reqBody.password, existUser.password)){
        throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Your Email or Password is incorrect!')
    }

    // Tao thong tin de dinh kem trong JWT Token: bao gom _id va email cua user
    const userInfo = {
        _id: existUser._id,
        email: existUser.email
    }

    const accessToken = await JwtProvider.generateToken(
        userInfo,
        env.ACCESS_TOKEN_SECRET_SIGNATURE,
        env.ACCESS_TOKEN_LIFE
        // 5
    )

    const refreshToken = await JwtProvider.refreshToken(
        userInfo,
        env.REFRESH_TOKEN_SECRET_SIGNATURE,
        env.REFRESH_TOKEN_LIFE
    )

    return {accessToken, refreshToken, ...pickUser(existUser)}
    } catch (error) { throw error}
}

const refreshToken = async (clientRefreshToken) => {
    try {
        const refreshTokenDecoded = await JwtProvider.verifyToken(clientRefreshToken, env.REFRESH_TOKEN_SECRET_SIGNATURE)
        const userInfo = {
            _id: refreshTokenDecoded._id,
            email: refreshTokenDecoded.email
        }
        const accessToken = await JwtProvider.generateToken(
            userInfo,
            env.ACCESS_TOKEN_SECRET_SIGNATURE,
            env.ACCESS_TOKEN_LIFE
        )
        return { accessToken }
    } catch (error) { throw error}
}

const update = async (userId, reqBody, userAvatarFile) => {
    try {
        const existUser = await userModel.findOneById(userId)
        if (!existUser) throw new ApiError(StatusCodes.NOT_FOUND, 'Account not found!')
        if(!existUser.isActive) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Your account is not active!')
        
        let updateData = {}
        
        // Nếu có thay đổi password
        if (reqBody.current_password && reqBody.new_password){
            if(!bcryptjs.compareSync(reqBody.current_password, existUser.password)){
                throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Current password is incorrect!')
            }
            updateData.password = bcryptjs.hashSync(reqBody.new_password, 8)
        }
        
        // Nếu có thay đổi displayName
        if (reqBody.displayName) {
            updateData.displayName = reqBody.displayName
        }

        // Nếu có thay đổi avatar (FormData) - upload lên Cloudinary
        if (userAvatarFile) {
            const uploadResult = await CloudinaryProvider.streamUpload(userAvatarFile.buffer, 'users')
            updateData.avatar = uploadResult.secure_url
        }

        // Kiểm tra có dữ liệu để update không
        if (Object.keys(updateData).length === 0) {
            throw new ApiError(StatusCodes.BAD_REQUEST, 'No data to update!')
        }

        // Gọi update 1 lần duy nhất với tất cả dữ liệu
        const updatedUser = await userModel.update(existUser._id, updateData)
        return pickUser(updatedUser)
    } catch (error) { throw error}
}

export const userService = {
    createNew,
    verifyAccount,
    login, 
    refreshToken,
    update
}