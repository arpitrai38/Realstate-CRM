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
import AddIcon from '@mui/icons-material/Add'
import { branchesApi, employeesApi, resolveAssetUrl, rolesApi } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import PasswordStrengthField from '../components/PasswordStrengthField.jsx'
import { useAuth } from '../context/useAuth.js'
import { getPasswordPolicyError } from '../utils/passwordPolicy.js'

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
  customRoleId: '',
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
  const [customRoles, setCustomRoles] = useState([])
  const [search, setSearch] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_EMP)
  const [activityDialog, setActivityDialog] = useState({ open: false, name: '', logs: [] })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [empList, branchList, customRoleList] = await Promise.all([
        employeesApi.list(search ? { search } : {}),
        branchesApi.list().catch(() => []),
        rolesApi.listCustom().catch(() => []),
      ])
      setEmployees(empList)
      setBranches(branchList)
      setCustomRoles(customRoleList)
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
      customRoleId: emp.customRoleId || '',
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
      const normalizedPayload = {
        ...form,
        customRoleId: form.customRoleId || null,
      }
      if (editingId) {
        delete normalizedPayload.password
        delete normalizedPayload.email
        await employeesApi.update(editingId, normalizedPayload)
        setSuccess('Employee updated.')
      } else {
        const pwError = getPasswordPolicyError(form.password, 'Initial password')
        if (pwError) {
          setError(pwError)
          return
        }
        await employeesApi.create(normalizedPayload)
        setSuccess('Employee created.')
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
        <CardContent sx={{ p: { xs: 2, sm: 2.5 }, pb: 2 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Employee & User Management
              </Typography>
            </Box>
            {hasPermission('employees', 'create') && (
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
                Add Employee
              </Button>
            )}
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
            <ExecutiveSearchField
              aria-label="Search team by name, email, or employee code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              sx={{ width: { xs: '100%', sm: 380 } }}
            />
            <Chip size="small" variant="outlined" label={`${employees.length} Employees`} sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }} />
          </Stack>
        </CardContent>
        <Box sx={{ overflowX: 'auto' }}>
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
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Avatar src={resolveAssetUrl(emp.profilePhotoUrl) || undefined} sx={{ width: 32, height: 32 }}>
                        {emp.name?.[0]}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {emp.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {emp.email}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>{emp.employeeCode || '—'}</TableCell>
                  <TableCell>
                    <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
                      <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                        {emp.role.replace('_', ' ')}
                      </Typography>
                      {emp.customRoleName && (
                        <Chip
                          size="small"
                          label={`Custom: ${emp.customRoleName}`}
                          color="primary"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  </TableCell>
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
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Stack
                      direction="row"
                      spacing={0.5}
                      sx={{
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        flexWrap: 'nowrap',
                        '& .MuiButton-root': { minWidth: 'auto', px: 1, whiteSpace: 'nowrap' },
                      }}
                    >
                      <Button
                        size="small"
                        onClick={async () => {
                          try {
                            const logs = await employeesApi.getActivity(emp.id)
                            setActivityDialog({ open: true, name: emp.name, logs })
                          } catch (err) {
                            setError(err.message)
                          }
                        }}
                      >
                        Activity
                      </Button>
                      {hasPermission('employees', 'edit') && (
                        <>
                          <Button component="label" size="small">
                            Photo
                            <input
                              type="file"
                              hidden
                              accept="image/*"
                              onChange={async (e) => {
                                const f = e.target.files?.[0]
                                e.target.value = ''
                                if (!f) return
                                try {
                                  await employeesApi.uploadPhoto(emp.id, f)
                                  setSuccess(`Profile photo updated for ${emp.name}.`)
                                  await loadData()
                                } catch (err) {
                                  setError(err.message)
                                }
                              }}
                            />
                          </Button>
                          <Button size="small" onClick={() => openEdit(emp)}>
                            Edit
                          </Button>
                          <Button
                            size="small"
                            color={emp.isActive ? 'warning' : 'success'}
                            onClick={async () => {
                              try {
                                await employeesApi.toggleStatus(emp.id, !emp.isActive)
                                setSuccess(`Employee ${emp.isActive ? 'disabled' : 'enabled'}.`)
                                await loadData()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            {emp.isActive ? 'Disable' : 'Enable'}
                          </Button>
                        </>
                      )}
                      {hasPermission('employees', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await employeesApi.remove(emp.id)
                              setSuccess('Employee removed.')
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
                  </TableCell>
                </TableRow>
              ))}
              {employees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No employees found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </Card>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
        <Box component="form" autoComplete="off" onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Full Name" name="emp_full_name" autoComplete="off" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Email"
                  name="emp_email_new"
                  type="email"
                  autoComplete="off"
                  required
                  disabled={Boolean(editingId)}
                  fullWidth
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  inputProps={
                    editingId
                      ? undefined
                      : {
                          readOnly: true,
                          onFocus: (e) => {
                            e.target.readOnly = false
                          },
                        }
                  }
                />
              </Grid>
              {!editingId && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <PasswordStrengthField
                    label="Initial Password"
                    name="emp_initial_secret"
                    autoComplete="new-password"
                    required
                    fullWidth
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    inputProps={{
                      readOnly: true,
                      onFocus: (e) => {
                        e.target.readOnly = false
                      },
                    }}
                  />
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Phone" name="emp_phone_new" autoComplete="off" fullWidth value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Base Role" fullWidth value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
                  {EMPLOYEE_ROLES.map((r) => (
                    <MenuItem key={r.value} value={r.value}>
                      {r.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  label="Custom Role (Optional)"
                  fullWidth
                  value={form.customRoleId}
                  helperText={
                    form.customRoleId
                      ? 'Custom role permissions will override the Base Role'
                      : 'Leave empty to use Base Role defaults'
                  }
                  onChange={(e) => {
                    const nextCustomId = e.target.value
                    const matched = customRoles.find((r) => r._id === nextCustomId)
                    setForm((p) => ({
                      ...p,
                      customRoleId: nextCustomId,
                      role:
                        matched && EMPLOYEE_ROLES.some((er) => er.value === matched.baseRole)
                          ? matched.baseRole
                          : p.role,
                    }))
                  }}
                >
                  <MenuItem value="">None (Use Base Role defaults)</MenuItem>
                  {customRoles.map((r) => (
                    <MenuItem key={r._id} value={r._id}>
                      {r.name} (Base: {r.baseRole.replace('_', ' ')})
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
        <DialogTitle sx={{ fontWeight: 700 }}>{activityDialog.name} — Recent Activity</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.25}>
            {activityDialog.logs.map((log) => (
              <Stack
                key={log._id}
                direction={{ xs: 'column', sm: 'row' }}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: { sm: 'center' },
                  gap: 1,
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: '#f8fafc',
                  border: '1px solid #edf0f5',
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <Chip
                    size="small"
                    label={log.module || 'system'}
                    color="primary"
                    variant="outlined"
                    sx={{ textTransform: 'capitalize', flexShrink: 0 }}
                  />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {String(log.action || '').replaceAll('_', ' ')}
                  </Typography>
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {new Date(log.createdAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Typography>
              </Stack>
            ))}
            {activityDialog.logs.length === 0 && (
              <Typography variant="body2" sx={{ color: 'text.secondary', py: 2, textAlign: 'center' }}>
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
