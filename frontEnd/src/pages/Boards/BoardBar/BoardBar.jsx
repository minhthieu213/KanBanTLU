import { useState } from 'react'
import Box from '@mui/material/Box'
import DashboardIcon from '@mui/icons-material/Dashboard'
import Chip from '@mui/material/Chip'
import VpnLockIcon from '@mui/icons-material/VpnLock'
import PublicIcon from '@mui/icons-material/Public'
import LockIcon from '@mui/icons-material/Lock'
import AddToDriveIcon from '@mui/icons-material/AddToDrive'
import BoltIcon from '@mui/icons-material/Bolt'
import BoardUserGroup from './BoardUserGroup'
import { Button, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Typography, Radio, RadioGroup, FormControlLabel } from '@mui/material'
import FilterListIcon from '@mui/icons-material/FilterList'
import { upperCaseFirstLetter } from '~/utils/upperCase'
import InviteBoardUser from './InviteBoardUser'
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined'
import { updateBoardCoverAPI, deleteBoardAPI, updateBoardDetailsAPI } from '~/apis'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentActiveBoard } from '~/redux/activeBoard/activeBoardSlice'
import { selectCurrentUser } from '~/redux/user/userSlice'
import { useNavigate } from 'react-router-dom'
import { socketIoInstance } from '~/socketClient'
import { toast } from 'react-toastify'

const BOARD_TYPES = {
  PUBLIC: 'public',
  PRIVATE: 'private'
}

const BOARD_CHIP_STYLE = {
  color: 'white',
  backgroundColor: 'transparent',
  border: 'none',
  paddingX: '5px',
  borderRadius: '4px',
  '.MuiSvgIcon-root':{
    color: 'white'
  },
  '&:hover':{
    bgcolor: 'primary.50'
  }
}

function BoardBar({ board }) {
  const dispatch = useDispatch()
  const currentUser = useSelector(selectCurrentUser)
  const navigate = useNavigate()
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false)
  const [openTypeDialog, setOpenTypeDialog] = useState(false)
  const [selectedType, setSelectedType] = useState(board?.type || BOARD_TYPES.PUBLIC)

  // Chuyển về string để so sánh chính xác
  const currentUserId = currentUser?._id?.toString()
  // Người tạo board LUÔN là admin (owner), bất kể board là public hay private
  const isAdmin = board?.owners?.some(owner => owner._id?.toString() === currentUserId)
  const isMember = board?.members?.some(member => member._id?.toString() === currentUserId)
  
  // Kiểm tra quyền thay đổi type:
  // - Board PRIVATE: chỉ admin (người tạo luôn là admin) mới có thể thay đổi
  // - Board PUBLIC: admin (người tạo luôn là admin) hoặc member đều có thể thay đổi
  const canChangeType = board?.type === BOARD_TYPES.PRIVATE ? isAdmin : (isAdmin || isMember)

  const handleChangeCover = async (event) => {
    const file = event.target.files?.[0]
    if (!file || !board?._id) return

    try {
      const updatedBoard = await updateBoardCoverAPI(board._id, file)
      dispatch(updateCurrentActiveBoard(updatedBoard))
    } catch (error) {
      // Error đã được xử lý bởi interceptor
      console.error('Update board cover error:', error)
    }
  }

  const handleDeleteBoard = () => {
    setOpenDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    if (!board?._id) {
      setOpenDeleteConfirm(false)
      return
    }

    try {
      await deleteBoardAPI(board._id)
      // Gửi realtime event cho các member khác
      socketIoInstance.emit('FE_BOARD_DELETED', {
        boardId: board._id,
        boardTitle: board.title,
        ownerIds: board.owners?.map(u => u._id) || [],
        memberIds: board.members?.map(u => u._id) || [],
        deletedBy: currentUser?.displayName || currentUser?.email
      })
      navigate('/boards')
    } catch (error) {
      // Error đã được xử lý bởi interceptor
      console.error('Delete board error:', error)
    } finally {
      setOpenDeleteConfirm(false)
    }
  }

  const handleCloseDeleteConfirm = () => {
    setOpenDeleteConfirm(false)
  }

  const handleOpenTypeDialog = () => {
    if (!canChangeType) {
      const boardTypeText = board?.type === BOARD_TYPES.PRIVATE ? 'private' : 'public'
      const permissionText = board?.type === BOARD_TYPES.PRIVATE 
        ? 'Only board admins can change board type in private boards'
        : 'You must be a member or admin of this board to change board type'
      toast.warning(`You do not have permission to change board type. ${permissionText}`)
      return
    }
    setSelectedType(board?.type || BOARD_TYPES.PUBLIC)
    setOpenTypeDialog(true)
  }

  const handleCloseTypeDialog = () => {
    setOpenTypeDialog(false)
  }

  const handleChangeBoardType = async () => {
    if (!board?._id || selectedType === board?.type) {
      handleCloseTypeDialog()
      return
    }

    try {
      const updatedBoard = await updateBoardDetailsAPI(board._id, { type: selectedType })
      // Backend đã trả về board đầy đủ thông tin (owners, members, columns, cards)
      // Cần xử lý tương tự như fetchBoardDetailsAPI để đảm bảo FE_allUsers và columns được sắp xếp đúng
      if (updatedBoard) {
        const boardToUpdate = {
          ...updatedBoard,
          // Tạo FE_allUsers từ owners và members
          FE_allUsers: (updatedBoard.owners || []).concat(updatedBoard.members || [])
        }
        dispatch(updateCurrentActiveBoard(boardToUpdate))
      } else {
        dispatch(updateCurrentActiveBoard(updatedBoard))
      }
      toast.success(`Board changed to ${upperCaseFirstLetter(selectedType)} successfully`)
      handleCloseTypeDialog()
    } catch (error) {
      // Error đã được xử lý bởi interceptor, chỉ cần log và đóng dialog
      console.error('Change board type error:', error)
      // Không cần hiển thị toast.error ở đây vì interceptor đã xử lý
      // Chỉ đóng dialog nếu có lỗi
      handleCloseTypeDialog()
    }
  }

  return (
    <Box px={2} sx={{
      width: '100%',
      height: (theme) => theme.trello.boardBarHeight,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      overflowX: 'auto',
      borderBottom: '1px solid white',
      // Nếu có cover thì dùng làm background, kèm overlay màu để dễ đọc chữ
      backgroundImage: board?.cover
        ? `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url(${board.cover})`
        : 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      bgcolor: (theme) => (theme.palette.mode === 'dark' ? "#111827" : "#3867d6"),
      '&::-webkit-scrollbar-track': { m: 2 }
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Tooltip title={board?.description}>
          <Chip
            sx={BOARD_CHIP_STYLE}
            icon={<DashboardIcon />}
            label={board?.title}
            clickable
          />
        </Tooltip>

        <Tooltip title={canChangeType ? 'Click to change board type' : 'You do not have permission to change board type'}>
          <Chip
            sx={BOARD_CHIP_STYLE}
            icon={board?.type === BOARD_TYPES.PUBLIC ? <PublicIcon /> : <LockIcon />}
            label={upperCaseFirstLetter(board?.type)}
            clickable={canChangeType}
            onClick={handleOpenTypeDialog}
          />
        </Tooltip>

        {/* Chip Cover đặt cạnh Public */}
        <input
          accept="image/*"
          style={{ display: 'none' }}
          id="board-cover-input"
          type="file"
          onChange={handleChangeCover}
        />
        <label htmlFor="board-cover-input">
          <Chip
            icon={<PhotoCameraIcon />}
            label="Cover"
            clickable
            sx={{
              ...BOARD_CHIP_STYLE
            }}
            component="span"
          />
        </label>

        {/* Delete board: 
            - Board PRIVATE: chỉ admin mới có thể xóa
            - Board PUBLIC: admin và member đều có thể xóa */}
        {((board?.type === BOARD_TYPES.PRIVATE && isAdmin) || 
          (board?.type === BOARD_TYPES.PUBLIC && (isAdmin || isMember))) && (
          <Chip
            sx={BOARD_CHIP_STYLE}
            icon={<DeleteOutlineOutlinedIcon />}
            label="Delete"
            clickable
            onClick={handleDeleteBoard}
          />
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <InviteBoardUser boardId={board._id}/>
        <BoardUserGroup boardUsers={board?.FE_allUsers}/>
      </Box>

      {/* Delete board confirm dialog */}
      <Dialog
        open={openDeleteConfirm}
        onClose={handleCloseDeleteConfirm}
      >
        <DialogTitle>Delete this board?</DialogTitle>
        <DialogContent>
          <Typography sx={{ mt: 1 }}>
            Are you sure you want to delete this board?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteConfirm}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change board type dialog */}
      <Dialog
        open={openTypeDialog}
        onClose={handleCloseTypeDialog}
      >
        <DialogTitle>Change Board Type</DialogTitle>
        <DialogContent>
          <Typography sx={{ mt: 1, mb: 2 }}>
            Select the visibility type for this board:
          </Typography>
          <RadioGroup
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <FormControlLabel
              value={BOARD_TYPES.PUBLIC}
              control={<Radio />}
              label={
                <Box>
                  <Typography variant="body1" fontWeight="bold">
                    Public
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    All members can invite users and assign admin permissions
                  </Typography>
                </Box>
              }
            />
            <FormControlLabel
              value={BOARD_TYPES.PRIVATE}
              control={<Radio />}
              label={
                <Box>
                  <Typography variant="body1" fontWeight="bold">
                    Private
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Only admins can invite users and assign admin permissions
                  </Typography>
                </Box>
              }
            />
          </RadioGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseTypeDialog}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleChangeBoardType}>
            Change
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default BoardBar