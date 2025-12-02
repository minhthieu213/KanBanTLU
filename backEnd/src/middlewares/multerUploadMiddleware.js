import multer from 'multer'
import { LIMIT_COMMON_FILE_SIZE, ALLOW_IMAGE_FILE_TYPES, ALLOW_ATTACHMENT_FILE_TYPES } from '~/utils/validators'

const createFileFilter = (allowedTypes) => {
    return (req, file, callback) => {
        console.log('multer file: ', file)

        if (!allowedTypes.includes(file.mimetype)) {
            const errMessage = 'File type is invalid.'
            return callback(errMessage, null)
        }
        return callback(null, true)
    }
}

const createUploader = (allowedTypes) => multer({
    limits: { fileSize: LIMIT_COMMON_FILE_SIZE },
    fileFilter: createFileFilter(allowedTypes)
})

const uploadImage = createUploader(ALLOW_IMAGE_FILE_TYPES)
const uploadAttachment = createUploader(ALLOW_ATTACHMENT_FILE_TYPES)

export const multerUploadMiddleware = { uploadImage, uploadAttachment }