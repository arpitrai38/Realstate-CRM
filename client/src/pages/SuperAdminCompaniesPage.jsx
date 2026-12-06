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
  Link,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import LaunchIcon from '@mui/icons-material/Launch'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { resolveAssetUrl, superAdminApi } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const STATUS_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  suspended: 'default',
}

export default function SuperAdminCompaniesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { enterCompanyWorkspace } = useAuth()
  const [companies, setCompanies] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState(() => searchParams.get('search') || '')

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      const timer = setTimeout(() => setSearch(q), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams])
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [enteringId, setEnteringId] = useState('')
  const [actionDialog, setActionDialog] = useState({ open: false, company: null, status: '', reason: '' })

  const loadCompanies = useCallback(async () => {
    try {
      setError('')
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const list = await superAdminApi.listCompanies(params)
      setCompanies(list)
    } catch (err) {
      setError(err.message)
    }
  }, [statusFilter, search])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCompanies()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadCompanies])

  const handleStatusUpdate = async () => {
    try {
      await superAdminApi.updateCompanyStatus(actionDialog.company._id, {
        status: actionDialog.status,
        reason: actionDialog.reason,
      })
      setActionDialog({ open: false, company: null, status: '', reason: '' })
      await loadCompanies()
    } catch (err) {
      setError(err.message)
    }
  }

  const openDetails = async (companyId) => {
    try {
      const details = await superAdminApi.getCompanyDetails(companyId)
      setSelected(details)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleEnterWorkspace = async (companyId) => {
    setError('')
    setEnteringId(companyId)
    try {
      await enterCompanyWorkspace(companyId)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setEnteringId('')
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Company Registrations & Tenants
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Card variant="outlined">
        <CardContent sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <ExecutiveSearchField
              aria-label="Search company name, admin email, or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: 280 } }}
            />
            <TextField
              select
              label="Status"
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: { xs: '100%', sm: 180 } }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="suspended">Suspended</MenuItem>
            </TextField>
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 200 }}>Company</TableCell>
                <TableCell>City</TableCell>
                <TableCell>Verification</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {companies.map((company) => (
                <TableRow key={company._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {company.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      {company.email} · {company.phone}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{company.city || '—'}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {company.verification?.isVerified ? (
                      <Stack spacing={0.25} sx={{ alignItems: 'flex-start' }}>
                        <Chip
                          size="small"
                          color="secondary"
                          variant="outlined"
                          icon={<VerifiedUserIcon />}
                          label={company.verification.documentType || 'Verified'}
                        />
                        {company.verification.documentNumber && (
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {company.verification.documentNumber}
                          </Typography>
                        )}
                      </Stack>
                    ) : (
                      <Chip size="small" label={company.gstNumber ? `GST: ${company.gstNumber}` : 'Unverified'} variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', textTransform: 'capitalize' }}>
                    {(company.subscriptionPlan || 'free_trial').replace('_', ' ')}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Chip
                      size="small"
                      label={company.status}
                      color={STATUS_COLORS[company.status] || 'default'}
                    />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'nowrap' }}>
                      {company.status === 'approved' && (
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<LaunchIcon />}
                          disabled={enteringId === company._id}
                          onClick={() => handleEnterWorkspace(company._id)}
                          sx={{ whiteSpace: 'nowrap' }}
                        >
                          {enteringId === company._id ? 'Opening...' : 'Enter Workspace'}
                        </Button>
                      )}
                      <Button size="small" onClick={() => openDetails(company._id)} sx={{ whiteSpace: 'nowrap' }}>
                        Details
                      </Button>
                      {company.status !== 'approved' && (
                        <Button
                          size="small"
                          color="success"
                          variant="outlined"
                          onClick={() =>
                            setActionDialog({ open: true, company, status: 'approved', reason: '' })
                          }
                        >
                          Approve
                        </Button>
                      )}
                      {company.status === 'pending' && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          onClick={() =>
                            setActionDialog({ open: true, company, status: 'rejected', reason: '' })
                          }
                        >
                          Reject
                        </Button>
                      )}
                      {company.status === 'approved' && (
                        <Button
                          size="small"
                          color="warning"
                          variant="outlined"
                          onClick={() =>
                            setActionDialog({ open: true, company, status: 'suspended', reason: '' })
                          }
                        >
                          Suspend
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {companies.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No companies found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={actionDialog.open}
        onClose={() => setActionDialog({ open: false, company: null, status: '', reason: '' })}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          Change status to &quot;{actionDialog.status}&quot;
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Reason / Note (optional)"
            fullWidth
            multiline
            rows={3}
            sx={{ mt: 1 }}
            value={actionDialog.reason}
            onChange={(e) => setActionDialog((prev) => ({ ...prev, reason: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionDialog({ open: false, company: null, status: '', reason: '' })}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleStatusUpdate}>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
        <DialogTitle>{selected?.company?.name}</DialogTitle>
        <DialogContent>
          {selected && (
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              <Typography variant="body2">Email: {selected.company.email}</Typography>
              <Typography variant="body2">Phone: {selected.company.phone}</Typography>
              <Typography variant="body2">GST: {selected.company.gstNumber || 'N/A'}</Typography>
              <Typography variant="body2">
                Verification: {selected.company.verification?.isVerified ? `${selected.company.verification.documentType} (${selected.company.verification.documentNumber})` : 'Not verified'}
              </Typography>
              <Typography variant="body2">
                Address: {selected.company.address || 'N/A'}, {selected.company.city}
              </Typography>
              <Typography variant="body2">
                Usage: {selected.usage.usersCount} users · {selected.usage.propertiesCount} properties ·{' '}
                {selected.usage.leadsCount} leads
              </Typography>
              {(selected.company.documents || []).length > 0 && (
                <Box sx={{ pt: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }} gutterBottom>
                    Uploaded Verification Documents
                  </Typography>
                  <Stack spacing={0.5}>
                    {selected.company.documents.map((doc, idx) => (
                      <Link key={idx} href={resolveAssetUrl(doc.fileUrl)} target="_blank" rel="noreferrer" variant="body2">
                        {doc.title} ({doc.category})
                      </Link>
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {selected?.company?.status === 'approved' && (
            <Button
              variant="contained"
              startIcon={<LaunchIcon />}
              onClick={() => handleEnterWorkspace(selected.company._id)}
            >
              Enter Workspace
            </Button>
          )}
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
