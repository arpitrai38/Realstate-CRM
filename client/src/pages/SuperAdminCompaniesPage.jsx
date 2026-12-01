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
import { superAdminApi } from '../api/client.js'

const STATUS_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  suspended: 'default',
}

export default function SuperAdminCompaniesPage() {
  const [companies, setCompanies] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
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

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Company Registrations & Tenants
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Approve, reject, suspend, or inspect registered real estate companies.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          label="Search company, email, or city"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 260 }}
        />
        <TextField
          select
          label="Status"
          size="small"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="pending">Pending</MenuItem>
          <MenuItem value="approved">Approved</MenuItem>
          <MenuItem value="rejected">Rejected</MenuItem>
          <MenuItem value="suspended">Suspended</MenuItem>
        </TextField>
      </Stack>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Company</TableCell>
                <TableCell>City</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {companies.map((company) => (
                <TableRow key={company._id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {company.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {company.email} · {company.phone}
                    </Typography>
                  </TableCell>
                  <TableCell>{company.city || '—'}</TableCell>
                  <TableCell>{company.subscriptionPlan}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={company.status}
                      color={STATUS_COLORS[company.status] || 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" onClick={() => openDetails(company._id)}>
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
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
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
            <Stack spacing={1} sx={{ mt: 1 }}>
              <Typography variant="body2">Email: {selected.company.email}</Typography>
              <Typography variant="body2">Phone: {selected.company.phone}</Typography>
              <Typography variant="body2">GST: {selected.company.gstNumber || 'N/A'}</Typography>
              <Typography variant="body2">
                Address: {selected.company.address || 'N/A'}, {selected.company.city}
              </Typography>
              <Typography variant="body2">
                Usage: {selected.usage.usersCount} users · {selected.usage.propertiesCount} properties ·{' '}
                {selected.usage.leadsCount} leads
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
