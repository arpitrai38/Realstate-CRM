import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Avatar,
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
import { branchesApi, employeesApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const EMPLOYEE_ROLES = [
  { value: 'company_admin', label: 'Company Admin' },
  { value: 'branch_manager', label: 'Branch Manager' },
  { value: 'sales_manager', label: 'Sales Manager' },
  { value: 'sales_executive', label: 'Sales Executive' },
  { value: 'accountant', label: 'Accountant' },
]

const EMPTY_EMP = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'sales_executive',
  branchId: '',
  department: 'Sales',
  designation: 'Sales Executive',
  teamName: '',
  monthlyTarget: 0,
  commissionRate: 2,
}

export default function EmployeesPage() {
  const { hasPermission } = useAuth()
  const [employees, setEmployees] = useState([])
  const [branches, setBranches] = useState([])
  const [search, setSearch] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_EMP)
  const [activityDialog, setActivityDialog] = useState({ open: false, name: '', logs: [] })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [empList, branchList] = await Promise.all([
        employeesApi.list(search ? { search } : {}),
        branchesApi.list().catch(() => []),
      ])
      setEmployees(empList)
      setBranches(branchList)
    } catch (err) {
      setError(err.message)
    }
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadData])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_EMP)
    setOpenForm(true)
  }

  const openEdit = (emp) => {
    setEditingId(emp.id)
    setForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone || '',
      password: '',
      role: emp.role,
      branchId: emp.branchId?._id || emp.branchId || '',
      department: emp.department || 'Sales',
      designation: emp.designation || '',
      teamName: emp.teamName || '',
      monthlyTarget: emp.monthlyTarget || 0,
      commissionRate: emp.commissionRate ?? 2,
    })
    setOpenForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      if (editingId) {
        const payload = { ...form }
        delete payload.password
        delete payload.email
        await employeesApi.update(editingId, payload)
        setSuccess('Employee updated.')
      } else {
        await employeesApi.create(form)
        setSuccess('Employee created.')
      }
      setOpenForm(false)
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Employee & User Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage staff profiles, roles, branches, sales targets, and commission rates.
          </Typography>
        </Box>
        {hasPermission('employees', 'create') && (
          <Button variant="contained" onClick={openCreate}>
            Add Employee
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <TextField
        label="Search by name, email, or employee code"
        size="small"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ maxWidth: 340 }}
      />

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Branch</TableCell>
                <TableCell>Target / Comm.</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map((emp) => (
                <TableRow key={emp.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar src={emp.profilePhotoUrl || undefined} sx={{ width: 32, height: 32 }}>
                        {emp.name?.[0]}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {emp.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {emp.email}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>{emp.employeeCode || '—'}</TableCell>
                  <TableCell>{emp.role.replace('_', ' ')}</TableCell>
                  <TableCell>{emp.branchId?.name || 'Unassigned'}</TableCell>
                  <TableCell>
                    ₹{(emp.monthlyTarget || 0).toLocaleString('en-IN')} · {emp.commissionRate}%
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={emp.isActive ? 'Active' : 'Inactive'}
                      color={emp.isActive ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        onClick={async () => {
                          const logs = await employeesApi.getActivity(emp.id)
                          setActivityDialog({ open: true, name: emp.name, logs })
                        }}
                      >
                        Activity
                      </Button>
                      {hasPermission('employees', 'edit') && (
                        <>
                          <Button size="small" onClick={() => openEdit(emp)}>
                            Edit
                          </Button>
                          <Button
                            size="small"
                            color={emp.isActive ? 'warning' : 'success'}
                            onClick={async () => {
                              await employeesApi.toggleStatus(emp.id, !emp.isActive)
                              await loadData()
                            }}
                          >
                            {emp.isActive ? 'Disable' : 'Enable'}
                          </Button>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {employees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No employees found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Full Name" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Email" type="email" required disabled={Boolean(editingId)} fullWidth value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              </Grid>
              {!editingId && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Initial Password" type="password" required fullWidth value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Phone" fullWidth value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Role" fullWidth value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
                  {EMPLOYEE_ROLES.map((r) => (
                    <MenuItem key={r.value} value={r.value}>
                      {r.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Assigned Branch" fullWidth value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}>
                  <MenuItem value="">Unassigned</MenuItem>
                  {branches.map((b) => (
                    <MenuItem key={b._id} value={b._id}>
                      {b.name} ({b.city})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Department" fullWidth value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Designation" fullWidth value={form.designation} onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Monthly Target (INR)" type="number" fullWidth value={form.monthlyTarget} onChange={(e) => setForm((p) => ({ ...p, monthlyTarget: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Commission (%)" type="number" inputProps={{ step: '0.1' }} fullWidth value={form.commissionRate} onChange={(e) => setForm((p) => ({ ...p, commissionRate: e.target.value }))} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingId ? 'Save Changes' : 'Create Employee'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={activityDialog.open} onClose={() => setActivityDialog({ open: false, name: '', logs: [] })} fullWidth maxWidth="sm">
        <DialogTitle>{activityDialog.name} — Recent Activity</DialogTitle>
        <DialogContent>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {activityDialog.logs.map((log) => (
              <Stack key={log._id} direction="row" justifyContent="space-between" sx={{ py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="body2">
                  {log.action} ({log.module})
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {new Date(log.createdAt).toLocaleString()}
                </Typography>
              </Stack>
            ))}
            {activityDialog.logs.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                No activity logs recorded yet.
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActivityDialog({ open: false, name: '', logs: [] })}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
