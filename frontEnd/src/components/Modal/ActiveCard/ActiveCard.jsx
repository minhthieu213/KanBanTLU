import { useRef, useState, useEffect } from "react"
import Box from "@mui/material/Box"
import Modal from "@mui/material/Modal"
import Typography from "@mui/material/Typography"
import CreditCardIcon from "@mui/icons-material/CreditCard"
import CancelIcon from "@mui/icons-material/Cancel"
import Grid from "@mui/material/Grid"
import Stack from "@mui/material/Stack"
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined"

import AttachFileOutlinedIcon from "@mui/icons-material/AttachFileOutlined"
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined"

import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined"
import MoreHorizIcon from "@mui/icons-material/MoreHoriz"

import SubjectRoundedIcon from "@mui/icons-material/SubjectRounded"
import DvrOutlinedIcon from "@mui/icons-material/DvrOutlined"
import LinkOutlinedIcon from "@mui/icons-material/LinkOutlined"
import Dialog from "@mui/material/Dialog"
import DialogTitle from "@mui/material/DialogTitle"
import DialogContent from "@mui/material/DialogContent"
import DialogActions from "@mui/material/DialogActions"
import Button from "@mui/material/Button"
import Menu from "@mui/material/Menu"
import MenuItem from "@mui/material/MenuItem"
import TextField from "@mui/material/TextField"
import IconButton from "@mui/material/IconButton"

import ToggleFocusInput from "~/components/Form/ToggleFocusInput"
import VisuallyHiddenInput from "~/components/Form/VisuallyHiddenInput"
import {
  singleFileValidator,
  ALLOW_ATTACHMENT_FILE_TYPES
} from "~/utils/validators"
import { toast } from "react-toastify"
import CardUserGroup from "./CardUserGroup"
import CardDescriptionMdEditor from "./CardDescriptionMdEditor"
import CardActivitySection from "./CardActivitySection"
import { useDispatch, useSelector } from "react-redux"
import {
  clearCurrentActiveCard,
  selectCurrentActiveCard,
  updateCurrentActiveCard
} from "~/redux/activeCard/activeCardSlice"
import {
  updateCardDetailsAPI,
  deleteCardAPI,
  uploadCardAttachmentAPI,
  uploadCardAttachmentLinkAPI,
  deleteCardAttachmentAPI,
  getCardDetailAPI
} from "~/apis"
import {
  updateCardInBoard,
  deleteCardInBoard
} from "~/redux/activeBoard/activeBoardSlice"
import { styled } from "@mui/material/styles"
import { selectCurrentUser } from "~/redux/user/userSlice"
import { CARD_MEMBER_ACTIONS } from "~/utils/constant"

const SidebarItem = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  cursor: "pointer",
  fontSize: "14px",
  fontWeight: "600",
  color: theme.palette.mode === "dark" ? "#90caf9" : "#172b4d",
  backgroundColor: theme.palette.mode === "dark" ? "#2f3542" : "#091e420f",
  padding: "10px",
  borderRadius: "4px",
  "&:hover": {
    backgroundColor:
      theme.palette.mode === "dark" ? "#33485D" : theme.palette.grey[300],
    "&.active": {
      color: theme.palette.mode === "dark" ? "#000000de" : "#0c66e4",
      backgroundColor: theme.palette.mode === "dark" ? "#90caf9" : "#e9f2ff",
    },
  },
}))

function ActiveCard() {
  const dispatch = useDispatch()
  const activeCard = useSelector(selectCurrentActiveCard)
  const currentUser = useSelector(selectCurrentUser)
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false)
  const [addAttachmentMenuAnchor, setAddAttachmentMenuAnchor] = useState(null)
  const [attachmentActionAnchor, setAttachmentActionAnchor] = useState(null)
  const [selectedAttachment, setSelectedAttachment] = useState(null)
  const [openAttachmentDeleteConfirm, setOpenAttachmentDeleteConfirm] =
    useState(false)
  const [openLinkDialog, setOpenLinkDialog] = useState(false)
  const [attachmentLink, setAttachmentLink] = useState("")
  const [attachmentLinkName, setAttachmentLinkName] = useState("")
  const [attachmentsKey, setAttachmentsKey] = useState(0)
  const attachmentFileInputRef = useRef(null)
  // const [isOpen, setIsOpen] = useState(true)
  // const handleOpenModal = () => setIsOpen(true)
  const handleCloseModal = () => {
    // setIsOpen(false)
    dispatch(clearCurrentActiveCard())
  }

  const syncCardState = (updatedCard) => {
    if (!updatedCard || !updatedCard._id) {
      console.error("Invalid card data in syncCardState:", updatedCard)
      return
    }
    dispatch(updateCurrentActiveCard(updatedCard))
    dispatch(updateCardInBoard(updatedCard))
    // Force re-render bằng cách update key
    setAttachmentsKey((prev) => prev + 1)
  }

  // Function dung chung cho update card, title, description ...
  const callApiUpdateCard = async (updateData) => {
    const updatedCard = await updateCardDetailsAPI(activeCard._id, updateData)
    syncCardState(updatedCard)
    return updatedCard
  }

  const onUpdateCardTitle = (newTitle) => {
    callApiUpdateCard({ title: newTitle.trim() }).catch(error => {
      console.error("Error updating card title:", error)
    })
  }

  const onUpdateCardDescription = (newDescription) => {
    callApiUpdateCard({ description: newDescription }).catch(error => {
      console.error("Error updating card description:", error)
    })
  }

  const onUploadCardCover = (event) => {
    console.log(event.target?.files[0])
    const error = singleFileValidator(event.target?.files[0])
    if (error) {
      toast.error(error)
      return
    }
    let reqData = new FormData()
    reqData.append("cardCover", event.target?.files[0])

    // Gọi API...
    toast.promise(
      callApiUpdateCard(reqData).finally(() => (event.target.value = "")),
      { pending: "Updating..." }
    )
  }

  const onUploadAttachment = (event) => {
    const file = event.target?.files[0]
    if (!file) return
    const error = singleFileValidator(file, ALLOW_ATTACHMENT_FILE_TYPES)
    if (error) {
      toast.error(error)
      return
    }

    const upload = async () => {
      await uploadCardAttachmentAPI(activeCard._id, file)

      // 🔥 Fetch lại full card để UI update ngay lập tức
      const freshCard = await getCardDetailAPI(activeCard._id)
      syncCardState(freshCard)
    }


    toast.promise(
      upload().finally(() => {
        event.target.value = ""
      }),
      { pending: "Uploading attachment..." }
    )
  }

  const onAddCardComment = async (commentToAdd) => {
    try {
      await callApiUpdateCard({ commentToAdd })
    } catch (error) {
      console.error("Error adding card comment:", error)
    }
  }
  const onUpdateCardMembers = (incomingMemberInfo) => {
    callApiUpdateCard({ incomingMemberInfo }).catch(error => {
      console.error("Error updating card members:", error)
    })
  }

  const handleAttachmentClick = (event) => {
    setAddAttachmentMenuAnchor(event.currentTarget)
  }

  const handleAddAttachmentMenuClose = () => {
    setAddAttachmentMenuAnchor(null)
  }

  const handleSelectAttachmentFile = () => {
    attachmentFileInputRef.current?.click()
    handleAddAttachmentMenuClose()
  }

  const handleOpenLinkDialog = () => {
    setAttachmentLink("")
    setAttachmentLinkName("")
    setOpenLinkDialog(true)
    handleAddAttachmentMenuClose()
  }

  const handleCloseLinkDialog = () => {
    setOpenLinkDialog(false)
  }

  const handleSubmitAttachmentLink = () => {
    if (!attachmentLink) {
      toast.error("Please enter a link")
      return
    }

    const upload = async () => {
      try {
        await uploadCardAttachmentLinkAPI(activeCard._id, {
          url: attachmentLink,
          name: attachmentLinkName
        })

        // 🔥 Load lại card mới nhất
        const freshCard = await getCardDetailAPI(activeCard._id)
        syncCardState(freshCard)

      } catch (error) {
        console.error("Error uploading attachment link:", error)
        toast.error("Failed to upload attachment link")
        throw error
      }
    }

    toast.promise(
      upload().then(() => {
        setOpenLinkDialog(false)
        setAttachmentLink("")
        setAttachmentLinkName("")
      }).catch(() => {
        // Error is already handled in upload() function
      }),
      { pending: "Saving link..." }
    )
  }

  const handleOpenAttachmentActions = (attachment, event) => {
    setSelectedAttachment(attachment)
    setAttachmentActionAnchor(event.currentTarget)
  }

  const handleAttachmentActionsClose = () => {
    setSelectedAttachment(null)
    setAttachmentActionAnchor(null)
  }

  const handleAttachmentActionOpen = () => {
    if (!selectedAttachment) return
    window.open(selectedAttachment.url, "_blank", "noopener,noreferrer")
    handleAttachmentActionsClose()
  }

  const handleAttachmentActionDelete = () => {
    setOpenAttachmentDeleteConfirm(true)
  }

  const confirmDeleteAttachment = async () => {
    if (!selectedAttachment) {
      setOpenAttachmentDeleteConfirm(false)
      return
    }

    const attachmentId = selectedAttachment._id || "by-url"
    const deletePayload = selectedAttachment._id
      ? undefined
      : { url: selectedAttachment.url }

    const remove = async () => {
      try {
        await deleteCardAttachmentAPI(
          activeCard._id,
          attachmentId,
          deletePayload
        )

        // 🔥 Load lại card mới nhất
        const freshCard = await getCardDetailAPI(activeCard._id)
        syncCardState(freshCard)
      } catch (error) {
        console.error("Error deleting attachment:", error)
        toast.error("Failed to delete attachment")
        throw error
      }
    }

    toast.promise(
      remove().finally(() => {
        setOpenAttachmentDeleteConfirm(false)
        handleAttachmentActionsClose()
      }),
      { pending: "Deleting attachment..." }
    )
  }

  const onDeleteCard = () => {
    setOpenDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    try {
      await deleteCardAPI(activeCard._id)
      dispatch(
        deleteCardInBoard({
          cardId: activeCard._id,
          columnId: activeCard.columnId,
        })
      )
      dispatch(clearCurrentActiveCard())
    } catch (error) {
      console.error("Error deleting card:", error)
      toast.error("Failed to delete card")
    } finally {
      setOpenDeleteConfirm(false)
    }
  }

  const handleCloseDeleteConfirm = () => {
    setOpenDeleteConfirm(false)
  }

  return (
    <Modal
      disableScrollLock
      open={Boolean(activeCard)}
      onClose={handleCloseModal} // Sử dụng onClose trong trường hợp muốn đóng Modal bằng nút ESC hoặc click ra ngoài Modal
      sx={{ overflowY: "auto" }}
    >
      <Box
        sx={{
          position: "relative",
          width: 900,
          maxWidth: 900,
          bgcolor: "white",
          boxShadow: 24,
          borderRadius: "8px",
          border: "none",
          outline: 0,
          padding: "40px 20px 20px",
          margin: "50px auto",
          backgroundColor: (theme) =>
            theme.palette.mode === "dark" ? "#1A2027" : "#fff"
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: "12px",
            right: "10px",
            cursor: "pointer",
          }}
        >
          <CancelIcon
            color="error"
            sx={{ "&:hover": { color: "error.light" } }}
            onClick={handleCloseModal}
          />
        </Box>

        {activeCard?.cover && (
          <Box sx={{ mb: 4 }}>
            <img
              style={{
                width: "100%",
                height: "320px",
                borderRadius: "6px",
                objectFit: "cover",
              }}
              src={activeCard?.cover}
              alt="card-cover"
            />
          </Box>
        )}

        <Box
          sx={{
            mb: 1,
            mt: -3,
            pr: 2.5,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <CreditCardIcon />

          {/* Feature 01: Xử lý tiêu đề của Card */}
          <ToggleFocusInput
            inputFontSize="22px"
            value={activeCard?.title}
            onChangedValue={onUpdateCardTitle}
          />
        </Box>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          {/* Left side */}
          <Grid item xs={12} sm={9}>
            <Box sx={{ mb: 3 }}>
              <Typography
                sx={{ fontWeight: "600", color: "primary.main", mb: 1 }}
              >
                Members
              </Typography>

              {/* Feature 02: Xử lý các thành viên của Card */}
              <CardUserGroup
                cardMemberIds={activeCard?.memberIds}
                onUpdateCardMembers={onUpdateCardMembers}
              />
            </Box>

            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <SubjectRoundedIcon />
                <Typography
                  variant="span"
                  sx={{ fontWeight: "600", fontSize: "20px" }}
                >
                  Description
                </Typography>
              </Box>

              {/* Feature 03: Xử lý mô tả của Card */}
              <CardDescriptionMdEditor
                cardDescriptionProp={activeCard?.description}
                handleUpdateCardDescription={onUpdateCardDescription}
              />
            </Box>

            {activeCard?.attachments && activeCard.attachments.length > 0 && (
              <Box
                sx={{ mb: 3 }}
                key={`attachments-${attachmentsKey}-${activeCard.attachments.length}`}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <AttachFileOutlinedIcon />
                  <Typography
                    variant="span"
                    sx={{ fontWeight: "600", fontSize: "20px" }}
                  >
                    Attachments
                  </Typography>
                </Box>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  {activeCard.attachments.map((attachment, index) => (
                    <Box
                      key={`${
                        attachment._id || attachment.url
                      }-${index}-${attachmentsKey}`}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        p: 1.5,
                        borderRadius: "6px",
                        border: (theme) => `1px solid ${theme.palette.divider}`,
                        backgroundColor: (theme) =>
                          theme.palette.background.paper,
                      }}
                    >
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        <LinkOutlinedIcon color="primary" />
                        <Box>
                          <Typography
                            sx={{ fontWeight: 600, color: "text.primary" }}
                          >
                            {attachment.name || `Attachment ${index + 1}`}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary" }}
                          >
                            {attachment.type === "link" ? "Link" : "File"}
                          </Typography>
                        </Box>
                      </Box>
                      <IconButton
                        onClick={(event) =>
                          handleOpenAttachmentActions(attachment, event)
                        }
                      >
                        <MoreHorizIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}

            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <DvrOutlinedIcon />
                <Typography
                  variant="span"
                  sx={{ fontWeight: "600", fontSize: "20px" }}
                >
                  Activity
                </Typography>
              </Box>

              {/* Feature 04: Xử lý các hành động, ví dụ comment vào Card */}
              <CardActivitySection
                cardComments={activeCard?.comments || []}
                onAddCardComment={onAddCardComment}
              />
            </Box>
          </Grid>

          {/* Right side */}
          <Grid item xs={12} sm={3}>
            <Typography
              sx={{ fontWeight: "600", color: "primary.main", mb: 1 }}
            >
              Actions
            </Typography>
            <Stack direction="column" spacing={1}>
              {/* Feature 05: Xử lý hành động bản thân user tự join vào card */}
              {!activeCard?.memberIds?.includes(currentUser._id) && (
                <SidebarItem
                  className="active"
                  onClick={() =>
                    onUpdateCardMembers({
                      userId: currentUser._id,
                      action: CARD_MEMBER_ACTIONS.ADD,
                    })
                  }
                >
                  <PersonOutlineOutlinedIcon fontSize="small" />
                  Join
                </SidebarItem>
              )}
              {/* Feature 06: Xử lý hành động cập nhật ảnh Cover của Card */}
              <SidebarItem className="active" component="label">
                <ImageOutlinedIcon fontSize="small" />
                Cover
                <VisuallyHiddenInput type="file" onChange={onUploadCardCover} />
              </SidebarItem>

              {/* Attachment */}
              <input
                ref={attachmentFileInputRef}
                type="file"
                style={{ display: "none" }}
                onChange={onUploadAttachment}
                accept={ALLOW_ATTACHMENT_FILE_TYPES.join(",")}
              />
              <SidebarItem onClick={handleAttachmentClick}>
                <AttachFileOutlinedIcon fontSize="small" />
                Attachment
              </SidebarItem>

              {/* Delete card action (trash icon) */}
              <SidebarItem onClick={onDeleteCard}>
                <DeleteOutlineOutlinedIcon fontSize="small" />
                Delete
              </SidebarItem>
            </Stack>
          </Grid>
        </Grid>

        {/* Attachment menu */}
        <Menu
          anchorEl={addAttachmentMenuAnchor}
          open={Boolean(addAttachmentMenuAnchor)}
          onClose={handleAddAttachmentMenuClose}
        >
          <MenuItem onClick={handleSelectAttachmentFile}>Upload file</MenuItem>
          <MenuItem onClick={handleOpenLinkDialog}>Attach link</MenuItem>
        </Menu>

        {/* Add link dialog */}
        <Dialog open={openLinkDialog} onClose={handleCloseLinkDialog}>
          <DialogTitle>Attach link</DialogTitle>
          <DialogContent
            sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}
          >
            <TextField
              label="Link URL"
              value={attachmentLink}
              onChange={(e) => setAttachmentLink(e.target.value)}
              fullWidth
            />
            <TextField
              label="Display name (optional)"
              value={attachmentLinkName}
              onChange={(e) => setAttachmentLinkName(e.target.value)}
              fullWidth
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseLinkDialog}>Cancel</Button>
            <Button onClick={handleSubmitAttachmentLink} variant="contained">
              Save
            </Button>
          </DialogActions>
        </Dialog>

        {/* Attachment actions menu */}
        <Menu
          anchorEl={attachmentActionAnchor}
          open={Boolean(attachmentActionAnchor)}
          onClose={handleAttachmentActionsClose}
        >
          <MenuItem onClick={handleAttachmentActionOpen}>
            {selectedAttachment?.type === "link" ? "Open link" : "Download"}
          </MenuItem>
          <MenuItem onClick={handleAttachmentActionDelete}>Delete</MenuItem>
        </Menu>
        <Dialog
          open={openAttachmentDeleteConfirm}
          onClose={() => setOpenAttachmentDeleteConfirm(false)}
        >
          <DialogTitle>Delete this attachment?</DialogTitle>
          <DialogContent>
            <Typography sx={{ mt: 1 }}>
              Are you sure you want to delete this file?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenAttachmentDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button
              color="error"
              variant="contained"
              onClick={confirmDeleteAttachment}
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete confirm dialog */}
        <Dialog open={openDeleteConfirm} onClose={handleCloseDeleteConfirm}>
          <DialogTitle>Delete this card?</DialogTitle>
          <DialogContent>
            <Typography sx={{ mt: 1 }}>
              Are you sure you want to delete this link?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDeleteConfirm}>Cancel</Button>
            <Button
              color="error"
              variant="contained"
              onClick={handleConfirmDelete}
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Modal>
  )
}

export default ActiveCard
