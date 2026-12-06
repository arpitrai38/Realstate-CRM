import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import DownloadIcon from '@mui/icons-material/Download'
import { reportsApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function ReportsPage() {
  const { hasPermission } = useAuth()
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' })
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    try {
      setError('')
      const data = await reportsApi.getAnalytics(dateFilter)
      setAnalytics(data)
    } catch (err) {
      setError(err.message)
    }
  }, [dateFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAnalytics()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAnalytics])

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Reports & Analytics
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap className="no-print">
          <Button variant="outlined" onClick={() => window.print()}>
            Print / Save PDF
          </Button>
          {hasPermission('reports', 'export') &&
            ['leads', 'properties', 'bookings', 'payments', 'commissions'].map((type) => (
              <Button
                key={type}
                size="small"
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={() => reportsApi.downloadCsv(type)}
              >
                {type} CSV
              </Button>
            ))}
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          type="date"
          size="small"
          label="From Date"
          InputLabelProps={{ shrink: true }}
          value={dateFilter.startDate}
          onChange={(e) => setDateFilter((p) => ({ ...p, startDate: e.target.value }))}
        />
        <TextField
          type="date"
          size="small"
          label="To Date"
          InputLabelProps={{ shrink: true }}
          value={dateFilter.endDate}
          onChange={(e) => setDateFilter((p) => ({ ...p, endDate: e.target.value }))}
        />
      </Stack>

      {analytics && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Property Inventory Report
                </Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Status</TableCell>
                        <TableCell>Units</TableCell>
                        <TableCell>Total Value</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {analytics.inventory.map((row) => (
                        <TableRow key={row._id}>
                          <TableCell>{row._id}</TableCell>
                          <TableCell>{row.count}</TableCell>
                          <TableCell>₹{Number(row.totalValue || 0).toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Booking & Payment Summary
                </Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Category / Status</TableCell>
                        <TableCell>Count</TableCell>
                        <TableCell>Amount</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {analytics.bookings.map((b) => (
                        <TableRow key={`bk-${b._id}`}>
                          <TableCell>Booking: {b._id}</TableCell>
                          <TableCell>{b.count}</TableCell>
                          <TableCell>₹{Number(b.value || 0).toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                      ))}
                      {analytics.payments.map((p) => (
                        <TableRow key={`pay-${p._id}`}>
                          <TableCell>Payment: {p._id}</TableCell>
                          <TableCell>{p.count}</TableCell>
                          <TableCell>₹{Number(p.total || 0).toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Lead Conversion & Sources
                </Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Stage / Source</TableCell>
                        <TableCell>Count</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {analytics.leads.byStage.map((s) => (
                        <TableRow key={`st-${s._id}`}>
                          <TableCell>Stage: {s._id}</TableCell>
                          <TableCell>{s.count}</TableCell>
                        </TableRow>
                      ))}
                      {analytics.leads.bySource.map((src) => (
                        <TableRow key={`src-${src._id}`}>
                          <TableCell>Source: {src._id}</TableCell>
                          <TableCell>{src.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Site Visits, Commissions & Marketing ROI
                </Typography>
                <Stack spacing={1.25}>
                  <Typography variant="body2">Total Site Visits: <strong>{analytics.siteVisitsCount}</strong></Typography>
                  <Typography variant="body2">
                    Marketing Budget / Spent: <strong>₹{Number(analytics.marketing.budget).toLocaleString('en-IN')} / ₹{Number(analytics.marketing.spent).toLocaleString('en-IN')}</strong>
                  </Typography>
                  <Typography variant="body2">
                    Marketing Attributed Revenue: <strong>₹{Number(analytics.marketing.revenue).toLocaleString('en-IN')}</strong>
                  </Typography>
                  {analytics.commissions.map((c) => (
                    <Typography key={c._id} variant="body2">
                      Commission ({c._id}): <strong>₹{Number(c.total).toLocaleString('en-IN')}</strong> ({c.count} records)
                    </Typography>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Stack>
  )
}
