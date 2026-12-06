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
import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import { useSearchParams } from 'react-router-dom'
import { portalApi } from '../api/client.js'

export default function CustomerPortalPage() {
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(0)
  const [properties, setProperties] = useState([])
  const [favourites, setFavourites] = useState([])
  const [overview, setOverview] = useState({ inquiries: [], visits: [], bookings: [], payments: [], tickets: [] })
  const [filters, setFilters] = useState(() => ({
    search: searchParams.get('search') || '',
    city: '',
    propertyType: '',
  }))

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      const timer = setTimeout(() => setFilters((p) => ({ ...p, search: q })), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams])
  const [visitDialog, setVisitDialog] = useState({ open: false, property: null, scheduledAt: '' })
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'Property', description: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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
      setSuccess(`Inquiry sent for ${property.title}.`)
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
      })
      setVisitDialog({ open: false, property: null, scheduledAt: '' })
      setSuccess('Site visit requested!')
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

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Customer Self-Service Portal
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        <Tab label={`Browse Properties (${properties.length})`} />
        <Tab label={`Favourites (${favourites.length})`} />
        <Tab label="My Inquiries & Visits" />
        <Tab label="Bookings & Payments" />
        <Tab label="Support Tickets" />
      </Tabs>

      {(tab === 0 || tab === 1) && (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField size="small" label="Search property or area" value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} />
            <TextField size="small" label="City" value={filters.city} onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))} />
          </Stack>

          <Grid container spacing={2.5}>
            {(tab === 1 ? properties.filter((p) => favourites.includes(p._id)) : properties).map((p) => {
              const isFav = favourites.includes(p._id)
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={p._id}>
                  <Card variant="outlined">
                    <CardContent>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700 }}>
                          ₹{Number(p.price).toLocaleString('en-IN')}
                        </Typography>
                        <IconButton color={isFav ? 'error' : 'default'} onClick={() => handleToggleFav(p._id)}>
                          {isFav ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                        </IconButton>
                      </Stack>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{p.title}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {p.location}{p.city ? `, ${p.city}` : ''}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                        {p.bhk} BHK · {p.superBuiltUpArea || p.areaSqFt || 0} sqft · {p.transactionType}
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                        <Button size="small" variant="outlined" onClick={() => handleInquiry(p)}>
                          Send Inquiry
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() =>
                            setVisitDialog({
                              open: true,
                              property: p,
                              scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                            })
                          }
                        >
                          Request Visit
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        </>
      )}

      {tab === 2 && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>My Inquiries</Typography>
                <Stack spacing={1}>
                  {overview.inquiries.map((inq) => (
                    <Stack key={inq._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2">{inq.interestedProperty?.title || inq.preferredLocation || inq.leadCode}</Typography>
                      <Chip size="small" label={inq.status} />
                    </Stack>
                  ))}
                  {overview.inquiries.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No inquiries yet.</Typography>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>My Site Visits</Typography>
                <Stack spacing={1}>
                  {overview.visits.map((v) => (
                    <Stack key={v._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2">{v.propertyId?.title} · {new Date(v.scheduledAt).toLocaleString()}</Typography>
                      <Chip size="small" label={v.status} />
                    </Stack>
                  ))}
                  {overview.visits.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No site visits requested yet.</Typography>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {tab === 3 && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>My Bookings</Typography>
                <Stack spacing={1}>
                  {overview.bookings.map((b) => (
                    <Stack key={b._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2">{b.bookingCode} · {b.propertyId?.title}</Typography>
                      <Chip size="small" label={`${b.status} (₹${Number(b.finalPayableAmount).toLocaleString('en-IN')})`} />
                    </Stack>
                  ))}
                  {overview.bookings.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No bookings yet.</Typography>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>My Payments & Receipts</Typography>
                <Stack spacing={1}>
                  {overview.payments.map((p) => (
                    <Stack key={p._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2">{p.paymentCode} ({p.paymentType})</Typography>
                      <Chip size="small" label={`${p.status} · ₹${Number(p.totalWithGst).toLocaleString('en-IN')}`} />
                    </Stack>
                  ))}
                  {overview.payments.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No payments yet.</Typography>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {tab === 4 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>Raise Support Ticket</Typography>
                <Box component="form" onSubmit={handleRaiseTicket}>
                  <Stack spacing={2}>
                    <TextField label="Subject" required value={ticketForm.subject} onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))} />
                    <TextField select label="Category" value={ticketForm.category} onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}>
                      {['Property', 'Booking', 'Payment', 'Other'].map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </TextField>
                    <TextField label="Description" multiline rows={3} required value={ticketForm.description} onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))} />
                    <Button type="submit" variant="contained">Submit Ticket</Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>My Tickets</Typography>
                <Stack spacing={1}>
                  {overview.tickets.map((t) => (
                    <Stack key={t._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2">{t.ticketCode}: {t.subject}</Typography>
                      <Chip size="small" label={t.status} />
                    </Stack>
                  ))}
                  {overview.tickets.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No tickets raised yet.</Typography>}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Dialog open={visitDialog.open} onClose={() => setVisitDialog({ open: false, property: null, scheduledAt: '' })} fullWidth maxWidth="xs">
        <DialogTitle>Request Site Visit — {visitDialog.property?.title}</DialogTitle>
        <Box component="form" onSubmit={handleRequestVisit}>
          <DialogContent>
            <TextField
              type="datetime-local"
              label="Preferred Date & Time"
              InputLabelProps={{ shrink: true }}
              fullWidth
              required
              sx={{ mt: 1 }}
              value={visitDialog.scheduledAt}
              onChange={(e) => setVisitDialog((p) => ({ ...p, scheduledAt: e.target.value }))}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setVisitDialog({ open: false, property: null, scheduledAt: '' })}>Cancel</Button>
            <Button type="submit" variant="contained">Submit Request</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
