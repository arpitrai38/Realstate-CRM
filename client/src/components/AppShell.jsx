import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import AddIcon from '@mui/icons-material/Add'
import AltRouteIcon from '@mui/icons-material/AltRoute'
import ApartmentIcon from '@mui/icons-material/Apartment'
import SmartToyIcon from '@mui/icons-material/SmartToy'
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
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import GroupIcon from '@mui/icons-material/Group'
import HandshakeIcon from '@mui/icons-material/Handshake'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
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
import { getStoredTokens, notificationsApi, resolveAssetUrl, SOCKET_BASE_URL, superAdminApi } from '../api/client.js'
import ExecutiveSearchField from './ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const DRAWER_WIDTH = 258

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
  const { user, company, logout, hasPermission, isImpersonating, exitCompanyWorkspace } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const [quickSearch, setQuickSearch] = useState('')
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifAnchor, setNotifAnchor] = useState(null)
  const [profileMenuAnchor, setProfileMenuAnchor] = useState(null)
  const [saStats, setSaStats] = useState(null)
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const searchInputRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const onGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (window.innerWidth < 600) {
          setMobileSearchOpen(true)
        } else {
          searchInputRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [])

  const isSuperAdmin = user?.role === 'super_admin'

  useEffect(() => {
    if (!isSuperAdmin) return
    let active = true
    superAdminApi
      .getOverview()
      .then((res) => {
        if (active) setSaStats(res?.stats || null)
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [isSuperAdmin, location.pathname])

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
      .catch(() => { })

    const socket = io(SOCKET_BASE_URL, {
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

  const toggleGroup = (title) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  const navGroups = isSuperAdmin
    ? [
      {
        title: 'Overview',
        plain: true,
        items: [
          { label: 'Dashboard', path: '/', icon: <DashboardIcon fontSize="small" />, visible: true },
        ],
      },
      {
        title: 'Organization & Tenants',
        icon: <BusinessIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'Companies & Workspaces',
            path: '/super-admin/companies',
            icon: <StorefrontIcon fontSize="small" />,
            badge: saStats?.totalCompanies != null ? String(saStats.totalCompanies) : null,
            visible: true,
          },
          {
            label: 'SaaS Plans & Billing',
            path: '/super-admin/saas',
            icon: <WorkspacePremiumIcon fontSize="small" />,
            badge: saStats?.openTicketsCount > 0 ? `${saStats.openTicketsCount} open` : null,
            badgeColor: 'error',
            visible: true,
          },
          {
            label: 'Roles & Permissions',
            path: '/settings/roles',
            icon: <SecurityIcon fontSize="small" />,
            visible: true,
          },
        ],
      },
      {
        title: 'Settings & Audit',
        icon: <SettingsIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'My Profile',
            path: '/profile',
            icon: <AccountCircleIcon fontSize="small" />,
            visible: true,
          },
          {
            label: 'Security & Sessions',
            path: '/settings/security',
            icon: <SettingsIcon fontSize="small" />,
            visible: true,
          },
        ],
      },
    ]
    : [
      {
        title: 'Overview',
        plain: true,
        items: [
          { label: 'Dashboard', path: '/', icon: <DashboardIcon fontSize="small" />, visible: true },
          {
            label: 'Customer Portal',
            path: '/portal',
            icon: <PublicIcon fontSize="small" />,
            visible: isCustomer,
          },
          {
            label: 'My Profile',
            path: '/profile',
            icon: <AccountCircleIcon fontSize="small" />,
            visible: isCustomer,
          },
        ],
      },
      {
        title: 'Organization',
        icon: <BusinessIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'Branches',
            path: '/branches',
            icon: <StorefrontIcon fontSize="small" />,
            visible: isTenantStaff && hasPermission('branches', 'view'),
          },
          {
            label: 'Employees & Agents',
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
          {
            label: 'Roles & Permissions',
            path: '/settings/roles',
            icon: <SecurityIcon fontSize="small" />,
            visible: hasPermission('roles', 'view'),
          },
        ],
      },
      {
        title: 'Properties',
        icon: <HomeWorkIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'All Properties',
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
        ],
      },
      {
        title: 'Sales & Leads',
        icon: <LeaderboardIcon sx={{ fontSize: 17 }} />,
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
            label: 'Bookings',
            path: '/bookings',
            icon: <HandshakeIcon fontSize="small" />,
            visible: isTenantStaff && hasPermission('bookings', 'view'),
          },
        ],
      },
      {
        title: 'Finance',
        icon: <ReceiptLongIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'Transactions & GST',
            path: '/finance',
            icon: <ReceiptLongIcon fontSize="small" />,
            visible: isTenantStaff && hasPermission('payments', 'view'),
          },
          {
            label: 'Commissions',
            path: '/commissions',
            icon: <MonetizationOnIcon fontSize="small" />,
            visible: isTenantStaff && hasPermission('commissions', 'view'),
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
        title: 'Marketing & AI',
        icon: <CampaignIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'Campaigns',
            path: '/marketing',
            icon: <CampaignIcon fontSize="small" />,
            visible: isTenantStaff && hasPermission('leads', 'view'),
          },
          {
            label: 'AI Assistant',
            path: '/ai-assistant',
            icon: <SmartToyIcon fontSize="small" />,
            visible: isTenantStaff,
          },
        ],
      },
      {
        title: 'Settings',
        icon: <SettingsIcon sx={{ fontSize: 17 }} />,
        items: [
          {
            label: 'Company Profile',
            path: '/company',
            icon: <DomainIcon fontSize="small" />,
            visible: hasPermission('settings', 'view'),
          },
          {
            label: 'Subscription & Plan',
            path: '/subscriptions',
            icon: <CardMembershipIcon fontSize="small" />,
            visible: hasPermission('subscriptions', 'view'),
          },
          {
            label: 'My Profile',
            path: '/profile',
            icon: <AccountCircleIcon fontSize="small" />,
            visible: !isCustomer,
          },
          {
            label: 'Security & Backup',
            path: '/settings/security',
            icon: <SettingsIcon fontSize="small" />,
            visible: user?.role !== 'customer',
          },
        ],
      },
    ]

  const allVisibleItems = navGroups.flatMap((g) => g.items.filter((i) => i.visible))
  const currentTitle =
    allVisibleItems.find((item) => item.path === location.pathname)?.label || 'Dashboard'

  const handleQuickSearch = (e) => {
    if (e.key !== 'Enter' || !quickSearch.trim()) return
    const q = encodeURIComponent(quickSearch.trim())
    if (isSuperAdmin) {
      navigate(`/super-admin/companies?search=${q}`)
      setMobileSearchOpen(false)
    } else if (isCustomer) {
      navigate(`/portal?search=${q}`)
      setMobileSearchOpen(false)
    } else if (hasPermission('properties', 'view')) {
      navigate(`/properties?search=${q}`)
      setMobileSearchOpen(false)
    } else if (hasPermission('leads', 'view')) {
      navigate(`/leads?search=${q}`)
      setMobileSearchOpen(false)
    }
  }

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#ffffff' }}>
      <Toolbar sx={{ gap: 1.5, px: 2.25, py: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
            color: 'white',
            boxShadow: '0 6px 14px rgba(249, 115, 22, 0.28)',
          }}
        >
          <ApartmentIcon fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.15, color: '#0f172a' }}>
            EstateFlow
          </Typography>
          <Typography variant="caption" noWrap sx={{ display: 'block', color: '#ea580c', fontWeight: 600, fontSize: '0.68rem' }}>
            {company ? company.name : 'Dream · Buy · Grow'}
          </Typography>
        </Box>
      </Toolbar>
      <Divider sx={{ borderColor: '#f1f5f9' }} />

      <Box sx={{ px: 1.5, py: 1.75, flexGrow: 1, overflowY: 'auto' }}>
        {navGroups.map((group) => {
          const visible = group.items.filter((i) => i.visible)
          if (visible.length === 0) return null
          const isOpen = !collapsedGroups[group.title]

          return (
            <Box key={group.title} sx={{ mb: 1.25 }}>
              {!group.plain && (
                <ListItemButton
                  onClick={() => toggleGroup(group.title)}
                  sx={{
                    borderRadius: 2,
                    py: 0.65,
                    px: 1.25,
                    mb: 0.25,
                    color: '#334155',
                    '&:hover': { bgcolor: '#f8fafc' },
                  }}
                >
                  {group.icon && (
                    <ListItemIcon sx={{ minWidth: 28, color: '#64748b' }}>
                      {group.icon}
                    </ListItemIcon>
                  )}
                  <ListItemText
                    primary={group.title}
                    primaryTypographyProps={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#1e293b',
                    }}
                  />
                  {isOpen ? (
                    <ExpandLessIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
                  ) : (
                    <ExpandMoreIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
                  )}
                </ListItemButton>
              )}

              <Collapse in={group.plain || isOpen} timeout="auto" unmountOnExit>
                <List disablePadding sx={{ pl: group.plain ? 0 : 1 }}>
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
                          borderRadius: 2.25,
                          mb: 0.35,
                          py: selected ? 0.9 : 0.65,
                          px: 1.25,
                          transition: 'all 0.15s ease',
                          color: '#475569',
                          '&:hover': { bgcolor: '#fff7ed', color: '#ea580c' },
                          '&.Mui-selected': {
                            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                            color: '#ffffff',
                            boxShadow: '0 6px 16px rgba(249, 115, 22, 0.28)',
                            '& .MuiListItemIcon-root': { color: '#ffffff' },
                            '&:hover': {
                              background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                            },
                          },
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 30, color: selected ? '#ffffff' : '#94a3b8' }}>
                          {item.icon}
                        </ListItemIcon>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontSize: '0.82rem',
                            fontWeight: selected ? 700 : 500,
                            noWrap: true,
                          }}
                        />
                        {item.badge && (
                          <Chip
                            size="small"
                            label={item.badge}
                            sx={{
                              ml: 0.5,
                              height: 19,
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              bgcolor: selected
                                ? 'rgba(255,255,255,0.24)'
                                : item.badgeColor === 'error'
                                  ? '#fee2e2'
                                  : '#fff7ed',
                              color: selected
                                ? '#ffffff'
                                : item.badgeColor === 'error'
                                  ? '#dc2626'
                                  : '#ea580c',
                            }}
                          />
                        )}
                      </ListItemButton>
                    )
                  })}
                </List>
              </Collapse>
            </Box>
          )
        })}
      </Box>

      {isSuperAdmin && (
        <Box sx={{ px: 1.75, pb: 1.75 }}>
          <Box
            onClick={() => {
              navigate('/super-admin/companies')
              setMobileOpen(false)
            }}
            sx={{
              p: 1.6,
              borderRadius: 3,
              cursor: 'pointer',
              background: 'linear-gradient(135deg, #18181b 0%, #27272a 55%, #7c2d12 100%)',
              color: 'white',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.16)',
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
            }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center',
                background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                color: '#18181b',
              }}
            >
              <WorkspacePremiumIcon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: '#fef3c7' }}>
                Super Admin
              </Typography>
              <Typography variant="caption" noWrap sx={{ display: 'block', color: 'rgba(255,255,255,0.72)' }}>
                Full Access
              </Typography>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  )

  const activeDesktopWidth = desktopOpen ? DRAWER_WIDTH : 0

  const handleToggleSidebar = () => {
    if (isDesktop) {
      setDesktopOpen((prev) => !prev)
    } else {
      setMobileOpen((prev) => !prev)
    }
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${activeDesktopWidth}px)` },
          ml: { md: `${activeDesktopWidth}px` },
          transition: 'width 225ms cubic-bezier(0.4, 0, 0.2, 1), margin-left 225ms cubic-bezier(0.4, 0, 0.2, 1)',
          borderBottom: '1px solid',
          borderColor: '#edf0f5',
          bgcolor: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(10px)',
          color: 'text.primary',
        }}
      >
        <Toolbar sx={{ gap: { xs: 1, sm: 1.75 }, minHeight: { xs: 60, sm: 64 } }}>
          <IconButton
            edge="start"
            onClick={handleToggleSidebar}
            title={isDesktop ? (desktopOpen ? 'Close sidebar' : 'Open sidebar') : 'Open navigation menu'}
            aria-label="Toggle sidebar navigation"
            sx={{
              bgcolor: '#fff7ed',
              border: '1px solid #fed7aa',
              color: '#ea580c',
              borderRadius: 2.25,
              width: 38,
              height: 38,
              flexShrink: 0,
              '&:hover': { bgcolor: '#ffedd5', borderColor: '#f97316' },
            }}
          >
            <MenuIcon fontSize="small" />
          </IconButton>

          {!desktopOpen && (
            <Stack
              direction="row"
              spacing={1}
              onClick={() => navigate('/')}
              sx={{
                display: { xs: 'none', md: 'flex' },
                alignItems: 'center',
                cursor: 'pointer',
                mr: 0.5,
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
                  color: 'white',
                }}
              >
                <ApartmentIcon sx={{ fontSize: 17 }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                EstateFlow
              </Typography>
            </Stack>
          )}

          <Box sx={{ minWidth: 0, flexGrow: 1, maxWidth: { xs: '60%', sm: 460 }, display: { xs: 'none', sm: 'block' } }}>
            <ExecutiveSearchField
              inputRef={searchInputRef}
              aria-label={
                isSuperAdmin
                  ? 'Search companies, cities, or email'
                  : isCustomer
                    ? 'Search verified properties'
                    : 'Search properties, leads, or customers'
              }
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              onClear={() => setQuickSearch('')}
              onKeyDown={handleQuickSearch}
              shortcut="⌘K"
            />
          </Box>

          <Box sx={{ minWidth: 0, flexGrow: 1, display: { xs: 'block', sm: 'none' } }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
              {currentTitle}
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }} />

          <Stack direction="row" spacing={{ xs: 0.5, sm: 1.25 }} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <IconButton
              color="inherit"
              onClick={() => setMobileSearchOpen((p) => !p)}
              sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
              title="Search"
              aria-label="Toggle quick search"
            >
              <SearchIcon />
            </IconButton>
            {isTenantStaff && hasPermission('properties', 'create') && (
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate('/properties')}
                sx={{
                  borderRadius: 99,
                  display: { xs: 'none', lg: 'inline-flex' },
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                }}
              >
                Add Property
              </Button>
            )}
            <IconButton
              color="inherit"
              onClick={(e) => setNotifAnchor(e.currentTarget)}
              title="Notifications"
              aria-label="Notifications"
              sx={{ bgcolor: '#f8fafc', border: '1px solid #edf0f5' }}
            >
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsNoneIcon fontSize="small" />
              </Badge>
            </IconButton>

            <Stack
              direction="row"
              spacing={1}
              role="button"
              tabIndex={0}
              aria-label="Open profile menu"
              onClick={(e) => setProfileMenuAnchor(e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setProfileMenuAnchor(e.currentTarget)
                }
              }}
              sx={{
                alignItems: 'center',
                pl: 0.6,
                pr: { xs: 0.6, sm: 1.1 },
                py: 0.4,
                borderRadius: 99,
                bgcolor: '#f8fafc',
                border: '1px solid #edf0f5',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': { bgcolor: '#fff7ed', borderColor: '#fed7aa' },
              }}
            >
              <Avatar
                src={resolveAssetUrl(user?.avatarUrl) || undefined}
                sx={{
                  width: 30,
                  height: 30,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                }}
              >
                {user?.name?.[0] || 'U'}
              </Avatar>
              <Box sx={{ minWidth: 0, maxWidth: 140, display: { xs: 'none', sm: 'block' } }}>
                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', lineHeight: 1.15 }} noWrap>
                  {user?.name}
                </Typography>
                <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block', fontSize: '0.67rem' }}>
                  {ROLE_LABELS[user?.role] || user?.role}
                </Typography>
              </Box>
              <KeyboardArrowDownIcon sx={{ fontSize: 16, color: 'text.secondary', display: { xs: 'none', sm: 'block' } }} />
            </Stack>

            <Menu
              anchorEl={profileMenuAnchor}
              open={Boolean(profileMenuAnchor)}
              onClose={() => setProfileMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{ sx: { minWidth: 210, mt: 0.75, borderRadius: 2.5 } }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                  {user?.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                  {user?.email}
                </Typography>
              </Box>
              <Divider />
              <MenuItem
                onClick={() => {
                  setProfileMenuAnchor(null)
                  navigate('/profile')
                }}
              >
                <ListItemIcon>
                  <AccountCircleIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Edit Profile</ListItemText>
              </MenuItem>
              {user?.role !== 'customer' && (
                <MenuItem
                  onClick={() => {
                    setProfileMenuAnchor(null)
                    navigate('/settings/security')
                  }}
                >
                  <ListItemIcon>
                    <SettingsIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Security & Preferences</ListItemText>
                </MenuItem>
              )}
              <Divider />
              <MenuItem
                onClick={() => {
                  setProfileMenuAnchor(null)
                  logout()
                }}
              >
                <ListItemIcon>
                  <LogoutIcon fontSize="small" color="error" />
                </ListItemIcon>
                <ListItemText sx={{ color: 'error.main' }}>Sign Out</ListItemText>
              </MenuItem>
            </Menu>

            <IconButton
              color="inherit"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, bgcolor: '#f8fafc', border: '1px solid #edf0f5' }}
            >
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Toolbar>
        {mobileSearchOpen && (
          <Box sx={{ px: 2, pb: 1.5, display: { xs: 'block', sm: 'none' } }}>
            <ExecutiveSearchField
              autoFocus
              aria-label={isSuperAdmin ? 'Search companies' : 'Search properties or locations'}
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              onClear={() => setQuickSearch('')}
              onKeyDown={handleQuickSearch}
            />
          </Box>
        )}
      </AppBar>

      <Popover
        open={Boolean(notifAnchor)}
        anchorEl={notifAnchor}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ width: { xs: 'calc(100vw - 24px)', sm: 360 }, maxWidth: '100%', maxHeight: 420, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, p: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Notifications ({unreadCount} unread)
            </Typography>
            {unreadCount > 0 && (
              <Button
                size="small"
                onClick={async () => {
                  try {
                    await notificationsApi.markAllRead()
                    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                    setUnreadCount(0)
                  } catch {
                    // ignore transient notification failure
                  }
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
                  try {
                    if (!n.isRead) {
                      await notificationsApi.markRead(n._id)
                      setNotifications((prev) =>
                        prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item)),
                      )
                      setUnreadCount((c) => Math.max(0, c - 1))
                    }
                  } catch {
                    // ignore transient notification failure
                  }
                }}
                sx={{
                  p: 1.5,
                  cursor: 'pointer',
                  bgcolor: n.isRead ? 'transparent' : 'rgba(249, 115, 22, 0.08)',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.04)' },
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: n.isRead ? 500 : 700 }}>
                  {n.title}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  {n.message}
                </Typography>
              </Box>
            ))}
            {notifications.length === 0 && (
              <Typography variant="body2" sx={{ color: 'text.secondary', p: 2, textAlign: 'center' }}>
                No notifications yet.
              </Typography>
            )}
          </Box>
        </Box>
      </Popover>

      <Box
        component="nav"
        sx={{
          width: { md: activeDesktopWidth },
          flexShrink: { md: 0 },
          transition: 'width 225ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRightColor: '#edf0f5' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="persistent"
          open={desktopOpen}
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRightColor: '#edf0f5' },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          maxWidth: '100%',
          p: { xs: 2, sm: 2.5, md: 3 },
          width: { xs: '100%', md: `calc(100% - ${activeDesktopWidth}px)` },
          transition: 'width 225ms cubic-bezier(0.4, 0, 0.2, 1)',
          mt: { xs: mobileSearchOpen ? 14 : 7.5, sm: 8 },
        }}
      >
        {isImpersonating && (
          <Alert
            severity="warning"
            variant="filled"
            sx={{ mb: 2.5, borderRadius: 2.5 }}
            action={
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                onClick={async () => {
                  await exitCompanyWorkspace()
                  navigate('/')
                }}
              >
                Exit to Super Admin
              </Button>
            }
          >
            <strong>Super Admin Direct Access:</strong> Managing <strong>{company?.name || 'Company'}</strong> as{' '}
            {user?.name} ({user?.email}). Actions are audited.
          </Alert>
        )}
        {children}
      </Box>
    </Box>
  )
}
