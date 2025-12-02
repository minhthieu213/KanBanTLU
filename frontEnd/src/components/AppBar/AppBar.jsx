import Box from "@mui/material/Box"
import ModeSelect from "../ModeSelect/ModeSelect"
import AppsIcon from "@mui/icons-material/Apps"
import logo from "~/assets/logo.svg"
import { Typography } from "@mui/material"
import Button from "@mui/material/Button"
import Tooltip from "@mui/material/Tooltip"
import HelpOutlineIcon from "@mui/icons-material/HelpOutline"
import LibraryAddIcon from "@mui/icons-material/LibraryAdd"
import Workspaces from "./Menu/Workspaces"
import Recent from "./Menu/Recent"
import Templates from "./Menu/Templates"
import Starred from "./Menu/Starred"
import Profile from "./Menu/Profile"
import { Link } from 'react-router-dom'
import { useState } from "react"
import Notifications from "./Notifications/Notifications"
import AutoCompleteSearchBoard from "./SearchBoards/AutoCompleteSearchBoard"

function AppBar() {
  const [searchValue, setSearchValue] = useState("")

  const handleSearchValue = (e) => {
    setSearchValue(e.target.value)
  }

  return (
    <Box
      px={2}
      sx={{
        width: "100%",
        height: (theme) => theme.trello.appBarHeight,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        overflowX: "auto",
        bgcolor: (theme) =>
          theme.palette.mode === "dark" ? "#111827" : "#3867d6",
        "&::-webkit-scrollbar-track": { m: 2 }
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Link to="/boards">
          <Tooltip title="Boards">
            <AppsIcon sx={{ color: "white", verticalAlign: 'middle' }} />
          </Tooltip>
        </Link>

        <Link to="/">
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              color: "white"
            }}
          >
            <img src={logo} alt="Trello Logo" style={{ width: 32, height: 32 }} />
            <Typography
              variant="span"
              sx={{ fontSize: "1.2rem", fontWeight: "bold" }}
            >
              KanBan TLU
            </Typography>
          </Box>
        </Link>
        <Box sx={{ display: { xs: "none", md: "flex" }, gap: 1 }}>
          {/* <Workspaces /> */}
          {/* <Recent />
          <Starred />
          <Templates /> */}
          {/* <Button
            sx={{
              color: "white",
              border: "none",
              "&:hover": { border: "none" }
            }}
            startIcon={<LibraryAddIcon />}
            variant="outlined"
          >
            Create
          </Button> */}
        </Box>
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <AutoCompleteSearchBoard/>
        <ModeSelect />

        <Notifications/>

        {/* <Tooltip title="Notification" sx={{ cursor: "pointer" }}>
          <HelpOutlineIcon sx={{ color: "white" }} />
        </Tooltip> */}
        <Profile />
      </Box>
    </Box>
  )
}

export default AppBar
