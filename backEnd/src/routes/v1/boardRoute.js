import express from 'express'
import { boardValidation } from '~/validations/boardValidation'
import { boardController } from '~/controllers/boardController'
import { authMiddleware } from '~/middlewares/authMiddleWare'
import { multerUploadMiddleware } from '~/middlewares/multerUploadMiddleware'

const Router = express.Router()


Router.route('/')
    .get(authMiddleware.isAuthorized, boardController.getBoards)
    .post(authMiddleware.isAuthorized, boardValidation.createNew, boardController.createNew)

Router.route('/:id')
    .get(authMiddleware.isAuthorized, boardController.getDetails)
    .put(authMiddleware.isAuthorized, boardValidation.update, boardController.update)
    .delete(authMiddleware.isAuthorized, boardController.deleteBoard)

Router.route('/:id/cover')
    .put(
        authMiddleware.isAuthorized,
        multerUploadMiddleware.uploadImage.single('boardCover'),
        boardController.updateCover
    )
    
Router.route('/supports/moving_card')
    .put(authMiddleware.isAuthorized, boardValidation.moveCardToDifferentColumn, boardController.moveCardToDifferentColumn)

Router.route('/:id/owners')
    .post(authMiddleware.isAuthorized, boardValidation.manageOwner, boardController.addOwner)
    .delete(authMiddleware.isAuthorized, boardValidation.manageOwner, boardController.removeOwner)
    
export const boardRoute = Router
