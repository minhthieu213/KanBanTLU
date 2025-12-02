export const inviteUserToBoardSocket = (socket) => {
    socket.on('FE_USER_INVITED_TO_BOARD', (invitation) => {
      socket.broadcast.emit('BE_USER_INVITED_TO_BOARD', invitation)
    })

    // Board deleted realtime notification
    socket.on('FE_BOARD_DELETED', (payload) => {
      // broadcast cho tất cả client khác (trừ người xóa)
      socket.broadcast.emit('BE_BOARD_DELETED', payload)
    })
}
