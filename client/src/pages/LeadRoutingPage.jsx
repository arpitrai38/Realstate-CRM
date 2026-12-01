import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  LinearProgress,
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
import MyLocationIcon from '@mui/icons-material/MyLocation'
import RouteIcon from '@mui/icons-material/Route'
import { employeesApi, leadsApi, routingApi } from '../api/client.js'

const ACTION_COLOR = {
  auto_route: 'success',
  fallback_route: 'warning',
  manual_transfer: 'info',
  auto_reassign: 'secondary',
}

export default function LeadRoutingPage() {
  const [branches, setBranches] = useState([])
  const [leads, setLeads] = useState([])
  const [employees, setEmployees] = useState([])
  const [logs, setLogs] = useState([])

  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [gpsCoords, setGpsCoords] = useState({ latitude: '', longitude: '', permissionGranted: false })
  const [ignoreWorkingHours, setIgnoreWorkingHours] = useState(false)
  const [lastResult, setLastResult] = useState(null)

  const [transferForm, setTransferForm] = useState({
    leadId: '',
    toBranchId: '',
    toExecutiveId: '',
    reason: '',
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      setError('')
      const [branchList, leadList, empList, logList] = await Promise.all([
        routingApi.getBranches(),
        leadsApi.list(),
        employeesApi.list().catch(() => []),
        routingApi.getLogs(),
      ])
      setBranches(branchList)
      setLeads(leadList)
      setEmployees(empList)
      setLogs(logList)
      if (leadList.length > 0) {
        setSelectedLeadId((prev) => prev || leadList[0]._id)
        setTransferForm((prev) => ({ ...prev, leadId: prev.leadId || leadList[0]._id }))
      }
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const detectBrowserGps = () => {
    setError('')
    if (!navigator.geolocation) {
      setError('Browser geolocation is not supported on this device.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          permissionGranted: true,
        })
        setSuccess(
          `Captured real GPS location: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
        )
      },
      (err) => {
        setError(`Location permission denied or unavailable (${err.message}). Routing will use lead PIN/city geocoding fallback.`)
        setGpsCoords({ latitude: '', longitude: '', permissionGranted: false })
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const handleAutoRoute = async () => {
    if (!selectedLeadId) return
    setError('')
    setSuccess('')
    try {
      const payload = {
        ignoreWorkingHours,
        ...(gpsCoords.permissionGranted && gpsCoords.latitude !== ''
          ? {
              customerLocation: {
                latitude: Number(gpsCoords.latitude),
                longitude: Number(gpsCoords.longitude),
                permissionGranted: true,
              },
            }
          : {}),
      }
      const res = await routingApi.autoRouteLead(selectedLeadId, payload)
      setLastResult(res)
      setSuccess(
        `Lead routed to ${res.selectedBranch.name}${
          res.assignedExecutive ? ` → ${res.assignedExecutive.name}` : ''
        }`,
      )
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleManualTransfer = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await routingApi.transferLead(transferForm.leadId, {
        toBranchId: transferForm.toBranchId,
        toExecutiveId: transferForm.toExecutiveId || null,
        reason: transferForm.reason || 'Manual transfer',
      })
      setSuccess('Lead transferred and selected branch notified.')
      setTransferForm((p) => ({ ...p, reason: '' }))
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Smart Location-Based Lead Routing
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Routes leads to the nearest eligible office of your company using real GPS or geocoded PIN/city, checking working hours and lead capacity.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6" fontWeight={600}>
                  Auto-Route Lead to Nearest Eligible Branch
                </Typography>

                <TextField
                  select
                  size="small"
                  label="Select Lead"
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                >
                  {leads.map((l) => (
                    <MenuItem key={l._id} value={l._id}>
                      {l.name} ({l.leadCode}) — {l.preferredLocation || l.preferredCity || l.preferredPinCode || 'No location'}
                    </MenuItem>
                  ))}
                </TextField>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                  <Button
                    variant="outlined"
                    startIcon={<MyLocationIcon />}
                    onClick={detectBrowserGps}
                  >
                    Detect Real GPS
                  </Button>
                  <TextField
                    size="small"
                    label="Latitude"
                    type="number"
                    inputProps={{ step: 'any' }}
                    value={gpsCoords.latitude}
                    onChange={(e) =>
                      setGpsCoords((p) => ({ ...p, latitude: e.target.value, permissionGranted: Boolean(e.target.value) }))
                    }
                  />
                  <TextField
                    size="small"
                    label="Longitude"
                    type="number"
                    inputProps={{ step: 'any' }}
                    value={gpsCoords.longitude}
                    onChange={(e) =>
                      setGpsCoords((p) => ({ ...p, longitude: e.target.value, permissionGranted: Boolean(e.target.value) }))
                    }
                  />
                </Stack>

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={ignoreWorkingHours}
                      onChange={(e) => setIgnoreWorkingHours(e.target.checked)}
                    />
                  }
                  label="Ignore branch working hours / holiday check (for after-hours testing)"
                />

                <Button
                  variant="contained"
                  startIcon={<RouteIcon />}
                  disabled={!selectedLeadId}
                  onClick={handleAutoRoute}
                >
                  Run Smart Routing
                </Button>

                {lastResult && (
                  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'background.default' }}>
                    <Typography variant="subtitle2" fontWeight={700}>
                      Result: {lastResult.selectedBranch.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {lastResult.routingLog.reason}
                    </Typography>
                    <Divider sx={{ my: 1 }} />
                    <Stack spacing={0.5}>
                      {(lastResult.routingLog.candidatesEvaluated || []).map((c, idx) => (
                        <Typography key={idx} variant="caption" color={c.eligible ? 'success.main' : 'text.secondary'}>
                          • {c.branchName}: {c.distanceKm != null ? `${c.distanceKm} km` : 'No coords'} —{' '}
                          {c.eligible ? 'Eligible' : `Skipped (${c.skipReason})`}
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Manual Lead Transfer
              </Typography>
              <Box component="form" onSubmit={handleManualTransfer}>
                <Stack spacing={2}>
                  <TextField
                    select
                    size="small"
                    label="Lead"
                    required
                    value={transferForm.leadId}
                    onChange={(e) => setTransferForm((p) => ({ ...p, leadId: e.target.value }))}
                  >
                    {leads.map((l) => (
                      <MenuItem key={l._id} value={l._id}>
                        {l.name} ({l.leadCode})
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="Target Branch"
                    required
                    value={transferForm.toBranchId}
                    onChange={(e) => setTransferForm((p) => ({ ...p, toBranchId: e.target.value }))}
                  >
                    {branches.filter((b) => b.isActive).map((b) => (
                      <MenuItem key={b._id} value={b._id}>
                        {b.name} ({b.city})
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="Target Executive (optional — auto-workload if blank)"
                    value={transferForm.toExecutiveId}
                    onChange={(e) => setTransferForm((p) => ({ ...p, toExecutiveId: e.target.value }))}
                  >
                    <MenuItem value="">Auto-pick lowest workload</MenuItem>
                    {employees.map((emp) => (
                      <MenuItem key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    size="small"
                    label="Transfer Reason"
                    value={transferForm.reason}
                    onChange={(e) => setTransferForm((p) => ({ ...p, reason: e.target.value }))}
                  />
                  <Button type="submit" variant="outlined">
                    Transfer Lead
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Branch Geo-Readiness & Capacity
          </Typography>
          <Grid container spacing={2}>
            {branches.map((b) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={b._id}>
                <Box sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
                  <Stack direction="row" justifyContent="space-between" mb={0.5}>
                    <Typography variant="subtitle2" fontWeight={700}>{b.name}</Typography>
                    <Chip size="small" label={b.isActive ? 'Active' : 'Inactive'} color={b.isActive ? 'success' : 'default'} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {b.city} - {b.pinCode} · {b.latitude != null ? `Geo (${b.latitude}, ${b.longitude})` : 'Missing lat/lng'}
                  </Typography>
                  <LinearProgress
                    sx={{ mt: 1 }}
                    variant="determinate"
                    value={Math.min(100, Math.round(((b.currentActiveLeadCount || 0) / Math.max(1, b.maxLeadCapacity)) * 100))}
                  />
                  <Typography variant="caption" color="text.secondary">
                    Capacity: {b.currentActiveLeadCount || 0} / {b.maxLeadCapacity}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Box sx={{ p: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              Lead Routing History & Audit Logs
            </Typography>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Lead</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Branch & Executive</TableCell>
                <TableCell>Distance / Source</TableCell>
                <TableCell>Reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log._id} hover>
                  <TableCell>{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{log.leadId?.name || '—'} ({log.leadId?.leadCode})</TableCell>
                  <TableCell>
                    <Chip size="small" label={log.actionType} color={ACTION_COLOR[log.actionType] || 'default'} />
                  </TableCell>
                  <TableCell>
                    {log.toBranchId?.name || '—'}
                    {log.assignedExecutiveId ? ` · ${log.assignedExecutiveId.name}` : ''}
                  </TableCell>
                  <TableCell>
                    {log.distanceKm != null ? `${log.distanceKm} km` : '—'} ({log.locationSource})
                  </TableCell>
                  <TableCell>{log.reason}</TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" color="text.secondary">No routing logs yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  )
}
