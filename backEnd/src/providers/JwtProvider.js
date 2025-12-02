import JWT from 'jsonwebtoken'
import ms from 'ms'

const normalizeExpiresIn = (tokenLife) => {
    if (tokenLife === undefined || tokenLife === null) {
        throw new Error('Token lifetime is not configured')
    }

    if (typeof tokenLife === 'number') {
        return tokenLife
    }

    const trimmedLife = tokenLife.toString().trim()
    if (!trimmedLife) {
        throw new Error('Token lifetime is empty')
    }

    if (/^\d+$/.test(trimmedLife)) {
        return Number(trimmedLife)
    }

    const msValue = ms(trimmedLife)
    if (typeof msValue !== 'number') {
        throw new Error('Token lifetime format is invalid')
    }
    return Math.floor(msValue / 1000)
}

/*
Function tao moi 1 token can 3 tham so dau vao
- userInfo: Nhung thong tin muon dinh kem vao token
- secretSignature: Chu ky bi mat (dang 1 chuoi string ngau nhien) 
- tokenLife: Thoi gian song cua token
 */
const generateToken = async (userInfo, secretSignature, tokenLife) => {
    try {
        const expiresIn = normalizeExpiresIn(tokenLife)
        return JWT.sign(userInfo, secretSignature, { algorithm: 'HS256', expiresIn })
    } catch (error) {
        throw new Error(error)
    }
}

// Ham tao refresh token
const refreshToken = async (userInfo, secretSignature, tokenLife) => {
    return generateToken(userInfo, secretSignature, tokenLife)
}

// Ham kiem tra 1 token co hop le hay khong ( kiem tra token duoc tao ra co dung voi cac chu ky bi mat hay k)
const verifyToken = async (token, secretSignature) => {
    try {
        return JWT.verify(token, secretSignature)
    } catch (error) {
        throw new Error(error)
    }
}

export const JwtProvider = {
    generateToken,
    refreshToken,
    verifyToken
}
