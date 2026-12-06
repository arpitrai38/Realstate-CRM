import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import BedIcon from '@mui/icons-material/Bed'
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import HandshakeIcon from '@mui/icons-material/Handshake'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import SendIcon from '@mui/icons-material/Send'
import SquareFootIcon from '@mui/icons-material/SquareFoot'
import VerifiedIcon from '@mui/icons-material/Verified'
import { useSearchParams } from 'react-router-dom'
import { portalApi, resolveAssetUrl } from '../api/client.js'
import { HeroWelcomeBanner, SparklineKpiCard } from '../components/DashboardWidgets.jsx'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const STATUS_COLORS = {
  Scheduled: 'info',
  Confirmed: 'primary',
  Completed: 'success',
  Closed: 'success',
  Verified: 'success',
  Approved: 'success',
  'Pending Approval': 'warning',
  Pending: 'warning',
  Open: 'warning',
  'In Progress': 'info',
  Resolved: 'success',
  Cancelled: 'error',
  Rejected: 'error',
}

function formatPriceINR(value) {
  const num = Number(value) || 0
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`
  return `₹${num.toLocaleString('en-IN')}`
}

export default function CustomerPortalPage() {
  const { user, company } = useAuth()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(0)
  const [properties, setProperties] = useState([])
  const [favourites, setFavourites] = useState([])
  const [overview, setOverview] = useState({ inquiries: [], visits: [], bookings: [], payments: [], tickets: [] })
  const [filters, setFilters] = useState(() => ({
    search: searchParams.get('search') || '',
    city: '',
    propertyType: '',
    transactionType: '',
  }))
  const [visitDialog, setVisitDialog] = useState({ open: false, property: null, scheduledAt: '', visitNotes: '' })
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'Property', description: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      const timer = setTimeout(() => setFilters((p) => ({ ...p, search: q })), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams])

  const loadAll = useCallback(async () => {
    try {
      const [browseRes, myRes] = await Promise.all([
        portalApi.browseProperties(filters),
        portalApi.getMyOverview(),
      ])
      setProperties(browseRes.properties || [])
      setFavourites(browseRes.favourites || [])
      setOverview(myRes)
    } catch (err) {
      setError(err.message)
    }
  }, [filters])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const handleToggleFav = async (propertyId) => {
    setError('')
    try {
      const res = await portalApi.toggleFavourite(propertyId)
      setFavourites(res.favourites || [])
    } catch (err) {
      setError(err.message)
    }
  }

  const handleInquiry = async (property) => {
    setError('')
    setSuccess('')
    try {
      await portalApi.submitInquiry({
        propertyId: property._id,
        preferredLocation: property.location,
        preferredCity: property.city,
        preferredPinCode: property.pinCode,
        budget: property.price,
        notes: `Portal inquiry for ${property.title}`,
      })
      setSuccess(`Inquiry sent for "${property.title}".`)
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRequestVisit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await portalApi.requestSiteVisit({
        propertyId: visitDialog.property._id,
        scheduledAt: visitDialog.scheduledAt,
        visitNotes: visitDialog.visitNotes,
      })
      setVisitDialog({ open: false, property: null, scheduledAt: '', visitNotes: '' })
      setSuccess('Site visit scheduled successfully!')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRaiseTicket = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await portalApi.raiseTicket(ticketForm)
      setTicketForm({ subject: '', category: 'Property', description: '' })
      setSuccess('Support ticket raised.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const displayedProperties =
    tab === 1 ? properties.filter((p) => favourites.includes(p._id)) : properties

  return (
    <Stack spacing={2.75}>
      <HeroWelcomeBanner
        userName={user?.name}
        subtitle={`Customer Property Marketplace${company ? ` · ${company.name}` : ''}`}
        growthLabel="My Activity"
        growthValue={`${overview.bookings.length} Bookings`}
        growthSub={`${favourites.length} saved · ${overview.visits.length} visits`}
      />

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2.25}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Verified Listings"
            value={properties.length}
            sub="Available & Reserved"
            icon={<HomeWorkIcon />}
            accentColor="#f97316"
            iconBg="#fff7ed"
            trendValues={[1, 2, 3, Math.max(1, properties.length)]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Saved Favourites"
            value={favourites.length}
            sub="Shortlisted homes"
            icon={<FavoriteIcon />}
            accentColor="#e11d48"
            iconBg="#fff1f2"
            trendValues={[0, 1, Math.max(1, favourites.length)]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Inquiries & Visits"
            value={overview.inquiries.length + overview.visits.length}
            sub={`${overview.visits.length} scheduled visits`}
            icon={<EventAvailableIcon />}
            accentColor="#2563eb"
            iconBg="#eff6ff"
            trendValues={[0, 1, Math.max(1, overview.visits.length + overview.inquiries.length)]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Bookings & Payments"
            value={overview.bookings.length}
            sub={`${overview.payments.length} receipts · ${overview.tickets.length} tickets`}
            icon={<HandshakeIcon />}
            accentColor="#10b981"
            iconBg="#ecfdf5"
            trendValues={[0, 1, Math.max(1, overview.bookings.length)]}
          />
        </Grid>
      </Grid>

      <Card variant="outlined">
        <CardContent sx={{ px: { xs: 1.5, sm: 2.5 }, py: '8px !important' }}>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
          >
            <Tab label={`Browse Properties (${properties.length})`} />
            <Tab label={`Favourites (${favourites.length})`} />
            <Tab label={`Inquiries & Visits (${overview.inquiries.length + overview.visits.length})`} />
            <Tab label={`Bookings & Payments (${overview.bookings.length})`} />
            <Tab label={`Support Tickets (${overview.tickets.length})`} />
          </Tabs>
        </CardContent>
      </Card>

      {(tab === 0 || tab === 1) && (
        <>
          <Card variant="outlined">
            <CardContent sx={{ p: { xs: 2, sm: 2.25 } }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' } }}>
                <ExecutiveSearchField
                  aria-label="Search verified properties, localities, or codes"
                  value={filters.search}
                  onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                  onClear={() => setFilters((p) => ({ ...p, search: '' }))}
                  sx={{ flexGrow: 1 }}
                />
                <TextField
                  size="small"
                  label="City"
                  sx={{ minWidth: { md: 160 } }}
                  value={filters.city}
                  onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
                />
                <TextField
                  select
                  size="small"
                  label="Property Type"
                  sx={{ minWidth: { md: 185 } }}
                  value={filters.propertyType}
                  onChange={(e) => setFilters((p) => ({ ...p, propertyType: e.target.value }))}
                >
                  <MenuItem value="">All Types</MenuItem>
                  {['Flat / Apartment', 'Villa / House', 'Plot / Land', 'Shop / Office', 'Warehouse'].map((pt) => (
                    <MenuItem key={pt} value={pt}>{pt}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="Buy / Rent"
                  sx={{ minWidth: { md: 140 } }}
                  value={filters.transactionType}
                  onChange={(e) => setFilters((p) => ({ ...p, transactionType: e.target.value }))}
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Sell">Buy</MenuItem>
                  <MenuItem value="Rent">Rent</MenuItem>
                </TextField>
                {(filters.search || filters.city || filters.propertyType || filters.transactionType) && (
                  <Button
                    size="small"
                    onClick={() => setFilters({ search: '', city: '', propertyType: '', transactionType: '' })}
                    sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                  >
                    Clear
                  </Button>
                )}
              </Stack>
            </CardContent>
          </Card>

          <Grid container spacing={2.5}>
            {displayedProperties.map((p, idx) => {
              const isFav = favourites.includes(p._id)
              const coverImg =
                resolveAssetUrl(p.images?.[0]) ||
                (idx % 2 === 0 ? '/images/hero-villa.jpg' : '/images/promo-tower.jpg')
              return (
                <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={p._id}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        boxShadow: '0 12px 28px rgba(15, 23, 42, 0.08)',
                        borderColor: '#fdba74',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        position: 'relative',
                        height: 175,
                        backgroundImage: `url(${coverImg})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        bgcolor: '#0f172a',
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.72) 100%)',
                        }}
                      />
                      <Stack
                        direction="row"
                        sx={{
                          position: 'relative',
                          zIndex: 1,
                          p: 1.5,
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        <Stack direction="row" spacing={0.75}>
                          <Chip
                            size="small"
                            label={p.transactionType === 'Rent' ? 'For Rent' : 'For Sale'}
                            sx={{ bgcolor: 'rgba(15, 23, 42, 0.78)', color: '#ffffff', fontWeight: 700 }}
                          />
                          {p.verificationStatus === 'verified' && (
                            <Chip
                              size="small"
                              icon={<VerifiedIcon sx={{ fontSize: 14, color: '#34d399 !important' }} />}
                              label="Verified"
                              sx={{ bgcolor: 'rgba(6, 78, 59, 0.85)', color: '#d1fae5', fontWeight: 700 }}
                            />
                          )}
                        </Stack>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleFav(p._id)}
                          sx={{
                            bgcolor: 'rgba(255,255,255,0.92)',
                            color: isFav ? '#e11d48' : '#64748b',
                            '&:hover': { bgcolor: '#ffffff' },
                          }}
                          aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
                        >
                          {isFav ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                        </IconButton>
                      </Stack>

                      <Box sx={{ position: 'absolute', left: 14, bottom: 12, zIndex: 1 }}>
                        <Typography variant="h6" sx={{ color: '#ffffff', fontWeight: 800, lineHeight: 1.1 }}>
                          {formatPriceINR(p.price)}
                          {p.transactionType === 'Rent' ? '/mo' : ''}
                        </Typography>
                      </Box>
                    </Box>

                    <CardContent sx={{ p: 2.25, flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                          {p.title}
                        </Typography>
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.35 }}>
                          <LocationOnIcon sx={{ fontSize: 15, color: '#ea580c' }} />
                          <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
                            {p.location}{p.city ? `, ${p.city}` : ''}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={1} sx={{ mt: 1.25, flexWrap: 'wrap' }} useFlexGap>
                          {p.bhk > 0 && (
                            <Chip
                              size="small"
                              variant="outlined"
                              icon={<BedIcon sx={{ fontSize: 14 }} />}
                              label={`${p.bhk} BHK`}
                            />
                          )}
                          <Chip
                            size="small"
                            variant="outlined"
                            icon={<SquareFootIcon sx={{ fontSize: 14 }} />}
                            label={`${Number(p.superBuiltUpArea || p.areaSqFt || 0).toLocaleString('en-IN')} sqft`}
                          />
                          <Chip size="small" label={p.furnishingStatus || p.propertyType} sx={{ bgcolor: '#f8fafc' }} />
                        </Stack>

                        {p.assignedAgentId?.name && (
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
                            Advisor: <strong>{p.assignedAgentId.name}</strong>
                          </Typography>
                        )}
                      </Box>

                      <Stack direction="row" spacing={1} sx={{ pt: 0.5 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          fullWidth
                          startIcon={<SendIcon sx={{ fontSize: 15 }} />}
                          onClick={() => handleInquiry(p)}
                          sx={{ borderColor: '#cbd5e1', color: '#0f172a' }}
                        >
                          Send Inquiry
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          fullWidth
                          onClick={() =>
                            setVisitDialog({
                              open: true,
                              property: p,
                              scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                              visitNotes: '',
                            })
                          }
                          sx={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }}
                        >
                          Schedule Visit
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
            {displayedProperties.length === 0 && (
              <Grid size={{ xs: 12 }}>
                <Alert severity="info">
                  {tab === 1
                    ? 'No favourite properties saved yet. Click the heart icon on any listing to shortlist it.'
                    : 'No matching properties found for your current filters.'}
                </Alert>
              </Grid>
            )}
          </Grid>
        </>
      )}

      {tab === 2 && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  My Inquiries ({overview.inquiries.length})
                </Typography>
                <Stack spacing={1.25}>
                  {overview.inquiries.map((inq) => (
                    <Stack
                      key={inq._id}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#f8fafc',
                        border: '1px solid #edf0f5',
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {inq.interestedProperty?.title || inq.preferredLocation || inq.leadCode}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          Code: {inq.leadCode} · {new Date(inq.createdAt).toLocaleDateString('en-IN')}
                        </Typography>
                      </Box>
                      <Chip size="small" label={inq.status} color={STATUS_COLORS[inq.status] || 'primary'} />
                    </Stack>
                  ))}
                  {overview.inquiries.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No inquiries sent yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  My Site Visits ({overview.visits.length})
                </Typography>
                <Stack spacing={1.25}>
                  {overview.visits.map((v) => (
                    <Stack
                      key={v._id}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#f8fafc',
                        border: '1px solid #edf0f5',
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {v.propertyId?.title || 'Property Tour'}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {new Date(v.scheduledAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Typography>
                      </Box>
                      <Chip size="small" label={v.status} color={STATUS_COLORS[v.status] || 'info'} />
                    </Stack>
                  ))}
                  {overview.visits.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No site visits requested yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {tab === 3 && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  My Bookings ({overview.bookings.length})
                </Typography>
                <Stack spacing={1.25}>
                  {overview.bookings.map((b) => (
                    <Stack
                      key={b._id}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#f8fafc',
                        border: '1px solid #edf0f5',
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {b.propertyId?.title || b.bookingCode}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {b.bookingCode} · Deal ₹{Number(b.finalPayableAmount).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                      <Chip size="small" label={b.status} color={STATUS_COLORS[b.status] || 'default'} />
                    </Stack>
                  ))}
                  {overview.bookings.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No bookings recorded yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  My Payments & Receipts ({overview.payments.length})
                </Typography>
                <Stack spacing={1.25}>
                  {overview.payments.map((p) => (
                    <Stack
                      key={p._id}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#f8fafc',
                        border: '1px solid #edf0f5',
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {p.paymentCode} · {p.paymentType}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {p.invoiceNumber || 'Receipt pending'} · ₹{Number(p.totalWithGst).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                      <Chip size="small" label={p.status} color={STATUS_COLORS[p.status] || 'default'} />
                    </Stack>
                  ))}
                  {overview.payments.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No payments recorded yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {tab === 4 && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                    <ConfirmationNumberIcon fontSize="small" />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Raise Support Ticket
                  </Typography>
                </Stack>
                <Box component="form" onSubmit={handleRaiseTicket}>
                  <Stack spacing={2}>
                    <TextField
                      label="Subject"
                      size="small"
                      required
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
                    />
                    <TextField
                      select
                      size="small"
                      label="Category"
                      value={ticketForm.category}
                      onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
                    >
                      {['Property', 'Booking', 'Payment', 'Other'].map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      label="Description"
                      multiline
                      rows={3}
                      required
                      value={ticketForm.description}
                      onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      sx={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }}
                    >
                      Submit Ticket
                    </Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  My Support Tickets ({overview.tickets.length})
                </Typography>
                <Stack spacing={1.25}>
                  {overview.tickets.map((t) => (
                    <Stack
                      key={t._id}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#f8fafc',
                        border: '1px solid #edf0f5',
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {t.ticketCode}: {t.subject}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                          {t.category} · {t.description}
                        </Typography>
                      </Box>
                      <Chip size="small" label={t.status} color={STATUS_COLORS[t.status] || 'default'} />
                    </Stack>
                  ))}
                  {overview.tickets.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No support tickets raised yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Dialog open={visitDialog.open} onClose={() => setVisitDialog({ open: false, property: null, scheduledAt: '', visitNotes: '' })} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>
          Schedule Visit — {visitDialog.property?.title}
        </DialogTitle>
        <Box component="form" onSubmit={handleRequestVisit}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField
                type="datetime-local"
                label="Preferred Date & Time"
                InputLabelProps={{ shrink: true }}
                fullWidth
                required
                value={visitDialog.scheduledAt}
                onChange={(e) => setVisitDialog((p) => ({ ...p, scheduledAt: e.target.value }))}
              />
              <TextField
                label="Notes / Special Requests (optional)"
                multiline
                rows={2}
                fullWidth
                value={visitDialog.visitNotes}
                onChange={(e) => setVisitDialog((p) => ({ ...p, visitNotes: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setVisitDialog({ open: false, property: null, scheduledAt: '', visitNotes: '' })}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              sx={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }}
            >
              Confirm Visit Request
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
