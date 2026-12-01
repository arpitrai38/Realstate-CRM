import { useEffect, useState } from 'react'
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import AddIcon from '@mui/icons-material/Add'
import AltRouteIcon from '@mui/icons-material/AltRoute'
import ApartmentIcon from '@mui/icons-material/Apartment'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import BadgeIcon from '@mui/icons-material/Badge'
import BarChartIcon from '@mui/icons-material/BarChart'
import BusinessIcon from '@mui/icons-material/Business'
import CampaignIcon from '@mui/icons-material/Campaign'
import CardMembershipIcon from '@mui/icons-material/CardMembership'
import ChecklistIcon from '@mui/icons-material/Checklist'
import DashboardIcon from '@mui/icons-material/Dashboard'
import DescriptionIcon from '@mui/icons-material/Description'
import DomainIcon from '@mui/icons-material/Domain'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import GroupIcon from '@mui/icons-material/Group'
import HandshakeIcon from '@mui/icons-material/Handshake'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import MenuIcon from '@mui/icons-material/Menu'
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import PersonPinIcon from '@mui/icons-material/PersonPin'
import PublicIcon from '@mui/icons-material/Public'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import SearchIcon from '@mui/icons-material/Search'
import SecurityIcon from '@mui/icons-material/Security'
import SettingsIcon from '@mui/icons-material/Settings'
import StorefrontIcon from '@mui/icons-material/Storefront'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import { useLocation, useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import { getStoredTokens, notificationsApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const DRAWER_WIDTH = 268

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  company_admin: 'Company Admin',
  branch_manager: 'Branch Manager',
  sales_manager: 'Sales Manager',
  sales_executive: 'Sales Executive',
  accountant: 'Accountant',
  customer: 'Customer',
}

export default function AppShell({ children }) {
  const { user, company, logout, hasPermission } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [quickSearch, setQuickSearch] = useState('')
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifAnchor, setNotifAnchor] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const tokens = getStoredTokens()
    if (!tokens?.accessToken || !user) return

    let active = true
    notificationsApi
      .list()
      .then((res) => {
        if (!active) return
        setNotifications(res.items || [])
        setUnreadCount(res.unreadCount || 0)
      })
      .catch(() => {})

    const socket = io('/', {
      auth: { token: tokens.accessToken },
      transports: ['websocket', 'polling'],
    })

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 50))
      setUnreadCount((prev) => prev + 1)
    })

    return () => {
      active = false
      socket.disconnect()
    }
  }, [user])

  const isTenantStaff = user?.role && !['super_admin', 'customer'].includes(user.role)
  const isCustomer = user?.role === 'customer'

  const navGroups = [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', path: '/', icon: <DashboardIcon fontSize="small" />, visible: true },
        {
          label: 'Customer Portal',
          path: '/portal',
          icon: <PublicIcon fontSize="small" />,
          visible: isCustomer,
        },
      ],
    },
    {
      title: 'CRM & Pipeline',
      items: [
        {
          label: 'Leads & Pipeline',
          path: '/leads',
          icon: <LeaderboardIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('leads', 'view'),
        },
        {
          label: 'Lead Routing',
          path: '/routing',
          icon: <AltRouteIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('leads', 'edit'),
        },
        {
          label: 'Customers',
          path: '/customers',
          icon: <GroupIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('customers', 'view'),
        },
        {
          label: 'Tasks & Follow-ups',
          path: '/tasks',
          icon: <ChecklistIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('tasks', 'view'),
        },
        {
          label: 'Site Visits',
          path: '/site-visits',
          icon: <EventAvailableIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('site_visits', 'view'),
        },
        {
          label: 'Bookings & Deals',
          path: '/bookings',
          icon: <HandshakeIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('bookings', 'view'),
        },
      ],
    },
    {
      title: 'Finance & Commissions',
      items: [
        {
          label: 'Payments & Finance',
          path: '/finance',
          icon: <ReceiptLongIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('payments', 'view'),
        },
        {
          label: 'Sales & Commissions',
          path: '/commissions',
          icon: <MonetizationOnIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('commissions', 'view'),
        },
      ],
    },
    {
      title: 'Inventory, Legal & AI',
      items: [
        {
          label: 'Properties',
          path: '/properties',
          icon: <HomeWorkIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('properties', 'view'),
        },
        {
          label: 'Property Owners',
          path: '/owners',
          icon: <PersonPinIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('owners', 'view'),
        },
        {
          label: 'Documents & Legal',
          path: '/documents',
          icon: <DescriptionIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('documents', 'view'),
        },
        {
          label: 'Marketing',
          path: '/marketing',
          icon: <CampaignIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('leads', 'view'),
        },
        {
          label: 'AI Sales Assistant',
          path: '/ai-assistant',
          icon: <AutoAwesomeIcon fontSize="small" />,
          visible: isTenantStaff,
        },
        {
          label: 'Reports & Analytics',
          path: '/reports',
          icon: <BarChartIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('reports', 'view'),
        },
      ],
    },
    {
      title: 'Organization',
      items: [
        {
          label: 'Branches & Offices',
          path: '/branches',
          icon: <StorefrontIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('branches', 'view'),
        },
        {
          label: 'Employees',
          path: '/employees',
          icon: <BadgeIcon fontSize="small" />,
          visible: isTenantStaff && hasPermission('employees', 'view'),
        },
        {
          label: 'Attendance & HR',
          path: '/hr',
          icon: <AccessTimeIcon fontSize="small" />,
          visible: isTenantStaff,
        },
      ],
    },
    {
      title: 'Administration',
      items: [
        {
          label: 'Companies (SaaS)',
          path: '/super-admin/companies',
          icon: <BusinessIcon fontSize="small" />,
          visible: user?.role === 'super_admin',
        },
        {
          label: 'SaaS Billing & Tickets',
          path: '/super-admin/saas',
          icon: <WorkspacePremiumIcon fontSize="small" />,
          visible: user?.role === 'super_admin',
        },
        {
          label: 'Company Profile',
          path: '/company',
          icon: <DomainIcon fontSize="small" />,
          visible: user?.role !== 'super_admin' && hasPermission('settings', 'view'),
        },
        {
          label: 'Subscription & Plan',
          path: '/subscriptions',
          icon: <CardMembershipIcon fontSize="small" />,
          visible: user?.role !== 'super_admin' && hasPermission('subscriptions', 'view'),
        },
        {
          label: 'Security & Backup',
          path: '/settings/security',
          icon: <SettingsIcon fontSize="small" />,
          visible: user?.role !== 'customer',
        },
        {
          label: 'Roles & Permissions',
          path: '/settings/roles',
          icon: <SecurityIcon fontSize="small" />,
          visible: user?.role === 'super_admin' || hasPermission('roles', 'view'),
        },
      ],
    },
  ]

  const allVisibleItems = navGroups.flatMap((g) => g.items.filter((i) => i.visible))
  const currentTitle =
    allVisibleItems.find((item) => item.path === location.pathname)?.label || 'Workspace'

  const handleQuickSearch = (e) => {
    if (e.key === 'Enter' && quickSearch.trim() && hasPermission('properties', 'view')) {
      navigate(`/properties?search=${encodeURIComponent(quickSearch.trim())}`)
    }
  }

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#ffffff' }}>
      <Toolbar sx={{ gap: 1.5, px: 2.5, py: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, #2563eb 0%, #059669 100%)',
            color: 'white',
            boxShadow: '0 6px 14px rgba(37, 99, 235, 0.28)',
          }}
        >
          <ApartmentIcon fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} lineHeight={1.2}>
            EstateFlow
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {company ? company.name : 'SaaS Control Center'}
          </Typography>
        </Box>
      </Toolbar>
      <Divider />

      <Box sx={{ px: 1.5, py: 2, flexGrow: 1, overflowY: 'auto' }}>
        {navGroups.map((group) => {
          const visible = group.items.filter((i) => i.visible)
          if (visible.length === 0) return null

          return (
            <Box key={group.title} sx={{ mb: 2 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{
                  px: 1.5,
                  mb: 0.75,
                  display: 'block',
                  fontSize: '0.68rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                {group.title}
              </Typography>
              <List disablePadding>
                {visible.map((item) => {
                  const selected = location.pathname === item.path
                  return (
                    <ListItemButton
                      key={item.path}
                      selected={selected}
                      onClick={() => {
                        navigate(item.path)
                        setMobileOpen(false)
                      }}
                      sx={{
                        borderRadius: 2.5,
                        mb: 0.4,
                        py: 0.9,
                        px: 1.5,
                        transition: 'all 0.15s ease',
                        '&.Mui-selected': {
                          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                          color: '#ffffff',
                          boxShadow: '0 6px 14px rgba(37, 99, 235, 0.22)',
                          '& .MuiListItemIcon-root': { color: '#ffffff' },
                          '&:hover': {
                            background: 'linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)',
                          },
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary' }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontSize: '0.85rem',
                          fontWeight: selected ? 700 : 500,
                        }}
                      />
                    </ListItemButton>
                  )
                })}
              </List>
            </Box>
          )
        })}
      </Box>

      {isTenantStaff && hasPermission('subscriptions', 'view') && (
        <Box sx={{ px: 2, pb: 1.5 }}>
          <Box
            sx={{
              p: 1.75,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #0f766e 0%, #059669 100%)',
              color: 'white',
            }}
          >
            <Typography variant="caption" sx={{ opacity: 0.85, fontWeight: 600 }}>
              Active Plan: {(company?.subscriptionPlan || 'free_trial').replace('_', ' ').toUpperCase()}
            </Typography>
            <Typography variant="body2" fontWeight={700} sx={{ mt: 0.25, mb: 1 }}>
              Scale Branches & AI
            </Typography>
            <Button
              size="small"
              fullWidth
              variant="contained"
              onClick={() => navigate('/subscriptions')}
              sx={{
                bgcolor: 'rgba(255,255,255,0.2)',
                color: 'white',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
              }}
            >
              Upgrade Plan
            </Button>
          </Box>
        </Box>
      )}

      <Divider />
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 2 }}>
        <Avatar
          sx={{
            width: 36,
            height: 36,
            background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
            fontSize: '0.9rem',
            fontWeight: 700,
          }}
        >
          {user?.name?.[0] || 'U'}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {user?.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" noWrap>
            {ROLE_LABELS[user?.role] || user?.role}
          </Typography>
        </Box>
        <IconButton size="small" onClick={logout} title="Sign out">
          <LogoutIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(10px)',
          color: 'text.primary',
        }}
      >
        <Toolbar sx={{ gap: 2 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen((prev) => !prev)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexShrink: 0 }}>
            <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
              {currentTitle}
            </Typography>
            {company && (
              <Stack direction="row" spacing={0.5} alignItems="center">
                <LocationOnOutlinedIcon sx={{ fontSize: 13, color: 'primary.main' }} />
                <Typography variant="caption" color="text.secondary">
                  {company.name}
                </Typography>
              </Stack>
            )}
          </Box>

          <Box sx={{ flexGrow: 1, maxWidth: 420, display: { xs: 'none', sm: 'block' }, ml: 2 }}>
            <TextField
              size="small"
              fullWidth
              placeholder="Search properties, leads, locations (Enter)..."
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              onKeyDown={handleQuickSearch}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                sx: { bgcolor: '#f3f6fb', borderRadius: 99, '& fieldset': { borderColor: 'transparent' } },
              }}
            />
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Stack direction="row" spacing={1} alignItems="center">
            {isTenantStaff && hasPermission('properties', 'create') && (
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate('/properties')}
                sx={{ borderRadius: 99, display: { xs: 'none', md: 'inline-flex' } }}
              >
                Add Property
              </Button>
            )}
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={ROLE_LABELS[user?.role] || user?.role}
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            />
            <IconButton color="inherit" onClick={(e) => setNotifAnchor(e.currentTarget)} title="Notifications">
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsNoneIcon />
              </Badge>
            </IconButton>
            <IconButton color="inherit" onClick={logout} title="Sign out">
              <LogoutIcon />
            </IconButton>
          </Stack>
        </Toolbar>
      </AppBar>

      <Popover
        open={Boolean(notifAnchor)}
        anchorEl={notifAnchor}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ width: 340, maxHeight: 420, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1.5 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Notifications ({unreadCount} unread)
            </Typography>
            {unreadCount > 0 && (
              <Button
                size="small"
                onClick={async () => {
                  await notificationsApi.markAllRead()
                  setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                  setUnreadCount(0)
                }}
              >
                Mark all read
              </Button>
            )}
          </Stack>
          <Divider />
          <Box sx={{ overflowY: 'auto', flexGrow: 1 }}>
            {notifications.map((n) => (
              <Box
                key={n._id}
                onClick={async () => {
                  if (!n.isRead) {
                    await notificationsApi.markRead(n._id)
                    setNotifications((prev) =>
                      prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item)),
                    )
                    setUnreadCount((c) => Math.max(0, c - 1))
                  }
                }}
                sx={{
                  p: 1.5,
                  cursor: 'pointer',
                  bgcolor: n.isRead ? 'transparent' : 'primary.light',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" fontWeight={n.isRead ? 500 : 700}>
                  {n.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {n.message}
                </Typography>
              </Box>
            ))}
            {notifications.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                No notifications yet.
              </Typography>
            )}
          </Box>
        </Box>
      </Popover>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRightColor: 'divider' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRightColor: 'divider' },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, md: 3.5 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: 8,
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
