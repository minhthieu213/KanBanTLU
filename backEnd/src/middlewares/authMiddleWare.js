import { StatusCodes } from "http-status-codes"
import { JwtProvider } from "~/providers/JwtProvider"
import { env } from "~/config/environment"
import ApiError from "~/utils/apiError"

const isAuthorized = async (req, res, next) => {
    // Lay accessToken nam trong phia request cookie phia client
    const clientAccessToken = req.cookies?.accessToken

    if(!clientAccessToken){
        next(new ApiError(StatusCodes.UNAUTHORIZED, 'Unauthorized! (token not found)'))
        return
    }

    try {
        // Giai ma token xem co hop le k
        const accessTokenDecoded = await JwtProvider.verifyToken(clientAccessToken, env.ACCESS_TOKEN_SECRET_SIGNATURE)
        // console.log(accessTokenDecoded)

        // Neu hop le luu thong tin giai ma
        req.jwtDecoded = accessTokenDecoded

        next()
    } catch (error) {
        // Neu accessToken het han > 1h
        if (error?.message?.includes('jwt expired')) {
            next(new ApiError(StatusCodes.GONE, 'Need to refresh foken.'))
            return
        }

        // Neu loi khac
        next(new ApiError(StatusCodes.UNAUTHORIZED, 'Unauthorized!'))
    }
}

export const authMiddleware = { isAuthorized }