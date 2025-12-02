import express from 'express'
import { cardValidation } from '~/validations/cardValidation'
import { cardController } from '~/controllers/cardController'
import { authMiddleware } from '~/middlewares/authMiddleWare'
import { multerUploadMiddleware } from '~/middlewares/multerUploadMiddleware'

const Router = express.Router()

Router.route('/')
    .post(authMiddleware.isAuthorized, cardValidation.createNew, cardController.createNew)

Router.route('/:id')
    .get(authMiddleware.isAuthorized, cardController.getDetails)
    .put(authMiddleware.isAuthorized, 
        multerUploadMiddleware.uploadImage.single('cardCover'), 
        cardValidation.update, cardController.update)
    .delete(authMiddleware.isAuthorized, cardController.deleteOne)

Router.route('/:id/attachments/file')
    .put(
        authMiddleware.isAuthorized,
        multerUploadMiddleware.uploadAttachment.single('cardAttachment'),
        cardController.uploadAttachment
    )

Router.route('/:id/attachments/link')
    .put(
        authMiddleware.isAuthorized,
        cardValidation.addAttachmentLink,
        cardController.addAttachmentLink
    )

Router.route('/:id/attachments/:attachmentId')
    .delete(
        authMiddleware.isAuthorized,
        cardController.removeAttachment
    )

export const cardRoute = Router
