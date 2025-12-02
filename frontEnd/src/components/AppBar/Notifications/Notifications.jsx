import { useEffect, useState } from 'react'
import moment from 'moment'
import Badge from '@mui/material/Badge'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import GroupAddIcon from '@mui/icons-material/GroupAdd'
import DoneIcon from '@mui/icons-material/Done'
import NotInterestedIcon from '@mui/icons-material/NotInterested'
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined'
import {
  selectCurrentNotifications,
  fetchInvitationsAPI,
  addNotification,
  updateBoardInvitationsAPI}
  from '~/redux/notifications/notificationsSlice'
import { useDispatch, useSelector } from 'react-redux'
import { socketIoInstance } from '~/socketClient'
import { selectCurrentUser } from '~/redux/user/userSlice'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'

const BOARD_INVITATION_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED'
}

function Notifications() {
  const navigate = useNavigate()
  const [anchorEl, setAnchorEl] = useState(null)
  const open = Boolean(anchorEl)
  const handleClickNotificationIcon = (event) => {
    setAnchorEl(event.currentTarget)
    setNewNotification(false)
  }
  const handleClose = () => {
    setAnchorEl(null)
  }
  const [newNotification, setNewNotification] = useState(false)
  const currentUser = useSelector(selectCurrentUser)
  const notifications = useSelector(selectCurrentNotifications)
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(fetchInvitationsAPI())

    const onReceiveNewInvitation = (invitation) => {
      if(invitation.inviteeId === currentUser._id){
        dispatch(addNotification(invitation))
        setNewNotification(true)
      }
    }

    const onBoardDeleted = (payload) => {
      const { boardId, ownerIds = [], memberIds = [], boardTitle, deletedBy } = payload || {}
      const userId = currentUser?._id
      if (!userId) return
      const isRelated = ownerIds.includes(userId) || memberIds.includes(userId)
      if (!isRelated) return

      toast.info(`Board "${boardTitle}" has been deleted by ${deletedBy || 'an admin'}.`, { theme: 'colored' })
      
      // Tạo notification object để thêm vào notifications list
      const boardDeletedNotification = {
        _id: `board-deleted-${boardId}-${Date.now()}`,
        type: 'BOARD_DELETED',
        boardId: boardId,
        boardTitle: boardTitle,
        deletedBy: deletedBy || 'an admin',
        createdAt: new Date().toISOString()
      }
      
      // Thêm vào Redux store
      dispatch(addNotification(boardDeletedNotification))
      setNewNotification(true)
      
      // Nếu user đang ở trong board bị xóa thì chuyển về board list
      if (boardId && window.location.pathname === `/boards/${boardId}`) {
        navigate('/boards')
      }
    }

    socketIoInstance.on('BE_USER_INVITED_TO_BOARD', onReceiveNewInvitation)
    socketIoInstance.on('BE_BOARD_DELETED', onBoardDeleted)
    return () => {
      socketIoInstance.off('BE_USER_INVITED_TO_BOARD', onReceiveNewInvitation)
      socketIoInstance.off('BE_BOARD_DELETED', onBoardDeleted)
    }
  }, [dispatch, currentUser?._id])

  const updateBoardInvitation = (status, invitationId) => {
    console.log('status: ', status, invitationId)
    dispatch(updateBoardInvitationsAPI({ status, invitationId }))
    .then((res) => {
      if(res.payload.boardInvitation.status === BOARD_INVITATION_STATUS.ACCEPTED){
        navigate(`/boards/${res.payload.boardInvitation.boardId}`)
      }
    })
  }

  return (
    <Box>
      <Tooltip title="Notifications">
        <Badge
          color="warning"
          // variant="none"
          // variant="dot"
          variant={newNotification ? 'dot' : 'none'}
          sx={{ cursor: 'pointer' }}
          id="basic-button-open-notification"
          aria-controls={open ? 'basic-notification-drop-down' : undefined}
          aria-haspopup="true"
          aria-expanded={open ? 'true' : undefined}
          onClick={handleClickNotificationIcon}
        >
          <NotificationsNoneIcon sx={{
            // color: 'white'
            // color: 'yellow'
            color: newNotification ? 'yellow':'white'
          }} />
        </Badge>
      </Tooltip>

      <Menu
        sx={{ mt: 2 }}
        id="basic-notification-drop-down"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{ 'aria-labelledby': 'basic-button-open-notification' }}
      >
        {(!notifications || notifications.length === 0) &&
          <MenuItem sx={{ minWidth: 200 }}>You do not have any new notifications.</MenuItem>}
        {notifications?.map((notification, index) => {
          // Kiểm tra xem đây có phải là board deletion notification không
          const isBoardDeleted = notification.type === 'BOARD_DELETED'
          
          return (
            <Box key={notification._id || index}>
              <MenuItem sx={{
                minWidth: 200,
                maxWidth: 360,
                overflowY: 'auto'
              }}>
                <Box sx={{ maxWidth: '100%', wordBreak: 'break-word', whiteSpace: 'pre-wrap', display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {/* Nội dung của thông báo */}
                  {isBoardDeleted ? (
                    // Board deletion notification
                    <>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box><DeleteOutlineOutlinedIcon fontSize="small" color="error" /></Box>
                        <Box>Board <strong>{notification.boardTitle}</strong> has been deleted by <strong>{notification.deletedBy}</strong></Box>
                      </Box>
                      {/* Thời gian của thông báo */}
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="span" sx={{ fontSize: '13px' }}>
                          {moment(notification.createdAt).format('llll')}
                        </Typography>
                      </Box>
                    </>
                  ) : (
                    // Board invitation notification
                    <>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box><GroupAddIcon fontSize="small" /></Box>
                        <Box><strong>{notification.inviter?.displayName}</strong> had invited you to join the board <strong>{notification.board?.title}</strong></Box>
                      </Box>

                      {notification.boardInvitation?.status === BOARD_INVITATION_STATUS.PENDING
                      &&
                      /* Khi Status của thông báo này là PENDING thì sẽ hiện 2 Button */
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
                          <Button
                            className="interceptor-loading"
                            type="submit"
                            variant="contained"
                            color="success"
                            size="small"
                            onClick={() => updateBoardInvitation(BOARD_INVITATION_STATUS.ACCEPTED, notification._id)}
                          >
                            Accept
                          </Button>
                          <Button
                            className="interceptor-loading"
                            type="submit"
                            variant="contained"
                            color="secondary"
                            size="small"
                            onClick={() => updateBoardInvitation(BOARD_INVITATION_STATUS.REJECTED, notification._id)}
                          >
                            Reject
                          </Button>
                        </Box>}


                      {/* Khi Status của thông báo này là ACCEPTED hoặc REJECTED thì sẽ hiện thông tin đó lên */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
                        {notification.boardInvitation?.status === BOARD_INVITATION_STATUS.ACCEPTED
                          && <Chip icon={<DoneIcon />} label="Accepted" color="success" size="small" />}
                        {notification.boardInvitation?.status === BOARD_INVITATION_STATUS.REJECTED
                          && <Chip icon={<NotInterestedIcon />} label="Rejected" size="small" />}
                      </Box>

                      {/* Thời gian của thông báo */}
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="span" sx={{ fontSize: '13px' }}>
                          {moment(notification.createdAt).format('llll')}
                        </Typography>
                      </Box>
                    </>
                  )}
                </Box>
              </MenuItem>
              {/* Cái đường kẻ Divider sẽ không cho hiện nếu là phần tử cuối */}
              {index !== (notifications?.length - 1) && <Divider />}
            </Box>
          )
        })}
      </Menu>
    </Box>
  )
}

export default Notifications
