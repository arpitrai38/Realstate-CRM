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
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { branchesApi, employeesApi, routingApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const EMPTY_BRANCH = {
  name: '',
  code: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  latitude: '',
  longitude: '',
  managerId: '',
  maxLeadCapacity: 50,
  startHour: '09:30',
  endHour: '18:30',
}

export default function BranchesPage() {
  const { hasPermission } = useAuth()
  const [branches, setBranches] = useState([])
  const [managers, setManagers] = useState([])
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_BRANCH)
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [branchList, empList] = await Promise.all([
        branchesApi.list(),
        employeesApi.list().catch(() => []),
      ])
      setBranches(branchList)
      setManagers(empList)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadData])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_BRANCH)
    setOpenForm(true)
  }

  const openEdit = (branch) => {
    setEditingId(branch._id)
    setForm({
      name: branch.name || '',
      code: branch.code || '',
      address: branch.address || '',
      city: branch.city || '',
      state: branch.state || '',
      pinCode: branch.pinCode || '',
      latitude: branch.latitude ?? '',
      longitude: branch.longitude ?? '',
      managerId: branch.managerId?._id || '',
      maxLeadCapacity: branch.maxLeadCapacity || 50,
      startHour: branch.workingHours?.start || '09:30',
      endHour: branch.workingHours?.end || '18:30',
    })
    setOpenForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const payload = {
      name: form.name,
      code: form.code,
      address: form.address,
      city: form.city,
      state: form.state,
      pinCode: form.pinCode,
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
      managerId: form.managerId || null,
      maxLeadCapacity: Number(form.maxLeadCapacity) || 50,
      workingHours: {
        start: form.startHour,
        end: form.endHour,
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
    }

    try {
      if (editingId) {
        await branchesApi.update(editingId, payload)
        setSuccess('Branch updated successfully.')
      } else {
        await branchesApi.create(payload)
        setSuccess('Branch created successfully.')
      }
      setOpenForm(false)
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={2.5}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2.5 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Branches & Offices
              </Typography>
            </Box>
            {hasPermission('branches', 'create') && (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={openCreate}
                sx={{
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                }}
              >
                Add New Office
              </Button>
            )}
          </Stack>

          <Grid container spacing={2.5}>
        {branches.map((branch) => {
          const usedPct = Math.min(
            100,
            Math.round(((branch.currentActiveLeadCount || 0) / Math.max(1, branch.maxLeadCapacity)) * 100),
          )
          return (
            <Grid size={{ xs: 12, md: 6 }} key={branch._id}>
              <Card variant="outlined">
                <CardContent>
                  <Stack spacing={1.5}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {branch.name} {branch.code ? `(${branch.code})` : ''}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {branch.address}, {branch.city} - {branch.pinCode}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={branch.isActive ? 'Active' : 'Inactive'}
                        color={branch.isActive ? 'success' : 'default'}
                      />
                    </Stack>

                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Manager: {branch.managerId?.name || 'Unassigned'} · Hours:{' '}
                      {branch.workingHours?.start || '09:30'}–{branch.workingHours?.end || '18:30'}
                      {branch.latitude != null && branch.longitude != null
                        ? ` · Geo: (${branch.latitude}, ${branch.longitude})`
                        : ''}
                    </Typography>

                    <Box>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption">Active Lead Capacity</Typography>
                        <Typography variant="caption">
                          {branch.currentActiveLeadCount || 0} / {branch.maxLeadCapacity}
                        </Typography>
                      </Stack>
                      <LinearProgress variant="determinate" value={usedPct} />
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                      <Button
                        size="small"
                        onClick={async () => {
                          try {
                            const res = await branchesApi.getDetails(branch._id)
                            setDetails(res)
                          } catch (err) {
                            setError(err.message)
                          }
                        }}
                      >
                        Performance
                      </Button>
                      {hasPermission('branches', 'edit') && (
                        <>
                          <Button size="small" onClick={() => openEdit(branch)}>
                            Edit
                          </Button>
                          <Button
                            size="small"
                            color={branch.isActive ? 'warning' : 'success'}
                            onClick={async () => {
                              try {
                                await branchesApi.toggleStatus(branch._id, !branch.isActive)
                                setSuccess(`Branch ${branch.isActive ? 'deactivated' : 'activated'}.`)
                                await loadData()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            {branch.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </>
                      )}
                      {hasPermission('branches', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await branchesApi.remove(branch._id)
                              setSuccess('Branch deleted.')
                              await loadData()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          )
        })}
        {branches.length === 0 && (
          <Grid size={{ xs: 12 }}>
            <Alert severity="info">No branches added yet. Click &quot;Add New Office&quot; to create your first branch.</Alert>
          </Grid>
        )}
          </Grid>
        </CardContent>
      </Card>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Branch' : 'Add New Office'}</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField label="Office Name" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Code" fullWidth value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Address" required fullWidth value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="City" required fullWidth value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="State" fullWidth value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="PIN Code" required fullWidth value={form.pinCode} onChange={(e) => setForm((p) => ({ ...p, pinCode: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Latitude" type="number" inputProps={{ step: 'any' }} fullWidth value={form.latitude} onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Longitude" type="number" inputProps={{ step: 'any' }} fullWidth value={form.longitude} onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={async () => {
                      setError('')
                      try {
                        const geo = await routingApi.geocode({
                          address: form.address,
                          city: form.city,
                          state: form.state,
                          pinCode: form.pinCode,
                        })
                        setForm((p) => ({ ...p, latitude: geo.latitude, longitude: geo.longitude }))
                      } catch (err) {
                        setError(err.message)
                      }
                    }}
                  >
                    Auto-Geocode Address
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      if (!navigator.geolocation) return
                      navigator.geolocation.getCurrentPosition(
                        (pos) =>
                          setForm((p) => ({
                            ...p,
                            latitude: pos.coords.latitude,
                            longitude: pos.coords.longitude,
                          })),
                        (err) => setError(err.message),
                      )
                    }}
                  >
                    Use Current GPS
                  </Button>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Branch Manager" fullWidth value={form.managerId} onChange={(e) => setForm((p) => ({ ...p, managerId: e.target.value }))}>
                  <MenuItem value="">Unassigned</MenuItem>
                  {managers.map((m) => (
                    <MenuItem key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Max Lead Capacity" type="number" fullWidth value={form.maxLeadCapacity} onChange={(e) => setForm((p) => ({ ...p, maxLeadCapacity: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField label="Opening Time" fullWidth value={form.startHour} onChange={(e) => setForm((p) => ({ ...p, startHour: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField label="Closing Time" fullWidth value={form.endHour} onChange={(e) => setForm((p) => ({ ...p, endHour: e.target.value }))} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingId ? 'Save Changes' : 'Create Branch'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(details)} onClose={() => setDetails(null)} fullWidth maxWidth="xs">
        <DialogTitle>{details?.branch?.name} Performance</DialogTitle>
        <DialogContent>
          {details && (
            <Stack spacing={1} sx={{ mt: 1 }}>
              <Typography variant="body2">Employees: {details.performance.employeesCount}</Typography>
              <Typography variant="body2">Properties: {details.performance.propertiesCount}</Typography>
              <Typography variant="body2">Total Leads: {details.performance.leadsCount}</Typography>
              <Typography variant="body2">Active Leads: {details.performance.activeLeadsCount}</Typography>
              <Typography variant="body2">
                Capacity Utilization: {details.performance.capacityUsedPercent}%
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetails(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
