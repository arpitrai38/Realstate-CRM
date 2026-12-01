import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControlLabel,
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
import { rolesApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function RolesPermissionsPage() {
  const { user, hasPermission } = useAuth()
  const [builtIn, setBuiltIn] = useState({ modules: [], roles: [] })
  const [customRoles, setCustomRoles] = useState([])
  const [selectedRoleKey, setSelectedRoleKey] = useState('company_admin')
  const [newRoleName, setNewRoleName] = useState('')
  const [newBaseRole, setNewBaseRole] = useState('sales_executive')
  const [financialAccess, setFinancialAccess] = useState(false)
  const [branchLevelOnly, setBranchLevelOnly] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadRoles = useCallback(async () => {
    try {
      const [builtInData, customData] = await Promise.all([
        rolesApi.getBuiltIn(),
        rolesApi.listCustom(),
      ])
      setBuiltIn(builtInData)
      setCustomRoles(customData)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRoles()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadRoles])

  const selectedRole = builtIn.roles.find((r) => r.key === selectedRoleKey)

  const handleCreateRole = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const base = builtIn.roles.find((r) => r.key === newBaseRole)
      await rolesApi.createCustom({
        name: newRoleName,
        baseRole: newBaseRole,
        financialAccess,
        branchLevelOnly,
        modules: base?.modules || {},
      })
      setNewRoleName('')
      setSuccess('Custom role created.')
      await loadRoles()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Role-Based Access Control (RBAC)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Inspect module permissions across the 7 system roles and manage custom company roles.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} mb={2}>
                <Typography variant="h6" fontWeight={600}>
                  Built-In Role Permission Matrix
                </Typography>
                <TextField
                  select
                  size="small"
                  label="Select Role"
                  value={selectedRoleKey}
                  onChange={(e) => setSelectedRoleKey(e.target.value)}
                  sx={{ minWidth: 220 }}
                >
                  {builtIn.roles.map((role) => (
                    <MenuItem key={role.key} value={role.key}>
                      {role.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              {selectedRole && (
                <>
                  <Stack direction="row" spacing={1} mb={2}>
                    <Chip
                      size="small"
                      label={selectedRole.financialAccess ? 'Financial Access: Yes' : 'Financial Access: No'}
                      color={selectedRole.financialAccess ? 'success' : 'default'}
                    />
                    <Chip
                      size="small"
                      label={selectedRole.branchLevelOnly ? 'Branch-Level Scope' : 'Company-Wide Scope'}
                      color="primary"
                      variant="outlined"
                    />
                  </Stack>

                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Module</TableCell>
                          <TableCell align="center">View</TableCell>
                          <TableCell align="center">Create</TableCell>
                          <TableCell align="center">Edit</TableCell>
                          <TableCell align="center">Delete</TableCell>
                          <TableCell align="center">Approve</TableCell>
                          <TableCell align="center">Export</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {builtIn.modules.map((mod) => {
                          const perm = selectedRole.modules?.[mod] || {}
                          return (
                            <TableRow key={mod}>
                              <TableCell sx={{ textTransform: 'capitalize' }}>
                                {mod.replace('_', ' ')}
                              </TableCell>
                              {['view', 'create', 'edit', 'delete', 'approve', 'export'].map((act) => (
                                <TableCell key={act} align="center">
                                  <Checkbox checked={Boolean(perm[act])} disabled size="small" />
                                </TableCell>
                              ))}
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            {user?.role !== 'super_admin' && hasPermission('roles', 'create') && (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    Create Custom Role
                  </Typography>
                  <Box component="form" onSubmit={handleCreateRole}>
                    <Stack spacing={2}>
                      <TextField
                        label="Custom Role Name"
                        size="small"
                        required
                        value={newRoleName}
                        onChange={(e) => setNewRoleName(e.target.value)}
                      />
                      <TextField
                        select
                        label="Base Template"
                        size="small"
                        value={newBaseRole}
                        onChange={(e) => setNewBaseRole(e.target.value)}
                      >
                        {builtIn.roles.map((role) => (
                          <MenuItem key={role.key} value={role.key}>
                            {role.label}
                          </MenuItem>
                        ))}
                      </TextField>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={financialAccess}
                            onChange={(e) => setFinancialAccess(e.target.checked)}
                          />
                        }
                        label="Financial Data Access"
                      />
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={branchLevelOnly}
                            onChange={(e) => setBranchLevelOnly(e.target.checked)}
                          />
                        }
                        label="Restrict to Assigned Branch"
                      />
                      <Button type="submit" variant="contained">
                        Create Role
                      </Button>
                    </Stack>
                  </Box>
                </CardContent>
              </Card>
            )}

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  Custom Roles ({customRoles.length})
                </Typography>
                <Stack spacing={1}>
                  {customRoles.map((role) => (
                    <Stack
                      key={role._id}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {role.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Base: {role.baseRole}
                        </Typography>
                      </Box>
                      {hasPermission('roles', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            await rolesApi.deleteCustom(role._id)
                            await loadRoles()
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </Stack>
                  ))}
                  {customRoles.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No custom roles created yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  )
}
