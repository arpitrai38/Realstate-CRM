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
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import EditIcon from '@mui/icons-material/Edit'
import { rolesApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export']

function normalizeModules(modulesList = [], rawModules = {}) {
  const result = {}
  for (const mod of modulesList) {
    const perm = rawModules?.[mod] || {}
    result[mod] = {
      view: Boolean(perm.view),
      create: Boolean(perm.create),
      edit: Boolean(perm.edit),
      delete: Boolean(perm.delete),
      approve: Boolean(perm.approve),
      export: Boolean(perm.export),
    }
  }
  return result
}

export default function RolesPermissionsPage() {
  const { user, hasPermission } = useAuth()
  const [builtIn, setBuiltIn] = useState({ modules: [], roles: [] })
  const [customRoles, setCustomRoles] = useState([])
  const [selectedRoleKey, setSelectedRoleKey] = useState('company_admin')
  const [draftCustom, setDraftCustom] = useState(null)
  const [savingDraft, setSavingDraft] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [newBaseRole, setNewBaseRole] = useState('sales_executive')
  const [financialAccess, setFinancialAccess] = useState(false)
  const [branchLevelOnly, setBranchLevelOnly] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const canCreateCustom = user?.role !== 'super_admin' && hasPermission('roles', 'create')
  const canEditCustom = user?.role !== 'super_admin' && hasPermission('roles', 'edit')
  const canDeleteCustom = user?.role !== 'super_admin' && hasPermission('roles', 'delete')

  const loadRoles = useCallback(async () => {
    try {
      const [builtInData, customData] = await Promise.all([
        rolesApi.getBuiltIn(),
        rolesApi.listCustom(),
      ])
      setBuiltIn(builtInData)
      setCustomRoles(customData)
      return { builtInData, customData }
    } catch (err) {
      setError(err.message)
      return null
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRoles()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadRoles])

  const isCustomSelected = selectedRoleKey.startsWith('custom:')
  const selectedCustomId = isCustomSelected ? selectedRoleKey.slice('custom:'.length) : null
  const selectedBuiltInRole = !isCustomSelected
    ? builtIn.roles.find((r) => r.key === selectedRoleKey)
    : null
  const selectedCustomRole = isCustomSelected
    ? customRoles.find((r) => r._id === selectedCustomId)
    : null

  const syncDraftFromCustomRole = useCallback(
    (roleObj, modulesList = builtIn.modules) => {
      if (!roleObj) {
        setDraftCustom(null)
        return
      }
      setDraftCustom({
        _id: roleObj._id,
        name: roleObj.name || '',
        baseRole: roleObj.baseRole || 'sales_executive',
        financialAccess: Boolean(roleObj.financialAccess),
        branchLevelOnly: Boolean(roleObj.branchLevelOnly),
        modules: normalizeModules(modulesList, roleObj.modules),
      })
    },
    [builtIn.modules],
  )

  const handleSelectRoleKey = (nextKey) => {
    setSelectedRoleKey(nextKey)
    setError('')
    setSuccess('')
    if (nextKey.startsWith('custom:')) {
      const id = nextKey.slice('custom:'.length)
      const found = customRoles.find((r) => r._id === id)
      syncDraftFromCustomRole(found)
    } else {
      setDraftCustom(null)
    }
  }

  const handleToggleModuleAction = (mod, action) => {
    if (!canEditCustom || !draftCustom) return
    setDraftCustom((prev) => {
      const cur = prev.modules?.[mod] || {}
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [mod]: {
            ...cur,
            [action]: !cur[action],
          },
        },
      }
    })
  }

  const handleToggleAllModuleActions = (mod, checked) => {
    if (!canEditCustom || !draftCustom) return
    setDraftCustom((prev) => ({
      ...prev,
      modules: {
        ...prev.modules,
        [mod]: ACTIONS.reduce((acc, act) => {
          acc[act] = checked
          return acc
        }, {}),
      },
    }))
  }

  const handleSaveCustomPermissions = async () => {
    if (!draftCustom?._id) return
    setError('')
    setSuccess('')
    setSavingDraft(true)
    try {
      const updated = await rolesApi.updateCustom(draftCustom._id, {
        name: draftCustom.name,
        financialAccess: draftCustom.financialAccess,
        branchLevelOnly: draftCustom.branchLevelOnly,
        modules: draftCustom.modules,
      })
      const reloaded = await loadRoles()
      syncDraftFromCustomRole(updated, reloaded?.builtInData?.modules || builtIn.modules)
      setSuccess(`Permissions saved for "${updated.name}".`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingDraft(false)
    }
  }

  const handleCreateRole = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const base = builtIn.roles.find((r) => r.key === newBaseRole)
      const created = await rolesApi.createCustom({
        name: newRoleName,
        baseRole: newBaseRole,
        financialAccess,
        branchLevelOnly,
        modules: base?.modules || {},
      })
      setNewRoleName('')
      const reloaded = await loadRoles()
      const modulesList = reloaded?.builtInData?.modules || builtIn.modules
      setSelectedRoleKey(`custom:${created._id}`)
      syncDraftFromCustomRole(created, modulesList)
      setSuccess(
        `Custom role "${created.name}" created. Toggle any module checkboxes in the matrix on the left and click Save Permissions.`,
      )
    } catch (err) {
      setError(err.message)
    }
  }

  const activeMatrixModules = isCustomSelected ? draftCustom?.modules : selectedBuiltInRole?.modules
  const hasActiveMatrix = Boolean(isCustomSelected ? draftCustom : selectedBuiltInRole)

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Role-Based Access Control (RBAC)
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card variant="outlined">
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5, mb: 2 }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {isCustomSelected ? 'Custom Role Permission Editor' : 'Built-In Role Permission Matrix'}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                  <TextField
                    select
                    size="small"
                    label="Select Role"
                    value={selectedRoleKey}
                    onChange={(e) => handleSelectRoleKey(e.target.value)}
                    sx={{ minWidth: { xs: '100%', sm: 230 } }}
                  >
                    {builtIn.roles.map((role) => (
                      <MenuItem key={role.key} value={role.key}>
                        Built-in · {role.label}
                      </MenuItem>
                    ))}
                    {customRoles.map((role) => (
                      <MenuItem key={role._id} value={`custom:${role._id}`}>
                        Custom · {role.name}
                      </MenuItem>
                    ))}
                  </TextField>

                  {isCustomSelected && canEditCustom && draftCustom && (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<SaveIcon />}
                      disabled={savingDraft || !draftCustom.name.trim()}
                      onClick={handleSaveCustomPermissions}
                      sx={{
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                      }}
                    >
                      {savingDraft ? 'Saving...' : 'Save Permissions'}
                    </Button>
                  )}
                </Stack>
              </Stack>

              {isCustomSelected && draftCustom && (
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{
                    alignItems: { sm: 'center' },
                    justifyContent: 'space-between',
                    p: 1.5,
                    mb: 2,
                    borderRadius: 2,
                    bgcolor: 'rgba(248, 250, 252, 0.9)',
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <TextField
                    size="small"
                    label="Custom Role Name"
                    value={draftCustom.name}
                    disabled={!canEditCustom}
                    onChange={(e) =>
                      setDraftCustom((prev) => ({ ...prev, name: e.target.value }))
                    }
                    sx={{ minWidth: { xs: '100%', sm: 220 } }}
                  />
                  <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', alignItems: 'center' }} useFlexGap>
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={Boolean(draftCustom.financialAccess)}
                          disabled={!canEditCustom}
                          onChange={(e) =>
                            setDraftCustom((prev) => ({
                              ...prev,
                              financialAccess: e.target.checked,
                            }))
                          }
                        />
                      }
                      label="Financial Access"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={Boolean(draftCustom.branchLevelOnly)}
                          disabled={!canEditCustom}
                          onChange={(e) =>
                            setDraftCustom((prev) => ({
                              ...prev,
                              branchLevelOnly: e.target.checked,
                            }))
                          }
                        />
                      }
                      label="Branch-Level Scope"
                    />
                  </Stack>
                </Stack>
              )}

              {!isCustomSelected && selectedBuiltInRole && (
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }} useFlexGap>
                  <Chip
                    size="small"
                    label={
                      selectedBuiltInRole.financialAccess
                        ? 'Financial Access: Yes'
                        : 'Financial Access: No'
                    }
                    color={selectedBuiltInRole.financialAccess ? 'success' : 'default'}
                  />
                  <Chip
                    size="small"
                    label={
                      selectedBuiltInRole.branchLevelOnly
                        ? 'Branch-Level Scope'
                        : 'Company-Wide Scope'
                    }
                    color="primary"
                    variant="outlined"
                  />
                </Stack>
              )}

              {hasActiveMatrix && (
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
                        {isCustomSelected && <TableCell align="center">All</TableCell>}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {builtIn.modules.map((mod) => {
                        const perm = activeMatrixModules?.[mod] || {}
                        const allChecked = ACTIONS.every((act) => Boolean(perm[act]))
                        const someChecked =
                          !allChecked && ACTIONS.some((act) => Boolean(perm[act]))
                        return (
                          <TableRow key={mod} hover>
                            <TableCell sx={{ textTransform: 'capitalize', fontWeight: 500 }}>
                              {mod.replace('_', ' ')}
                            </TableCell>
                            {ACTIONS.map((act) => (
                              <TableCell key={act} align="center">
                                <Checkbox
                                  checked={Boolean(perm[act])}
                                  disabled={!isCustomSelected || !canEditCustom}
                                  onChange={() => handleToggleModuleAction(mod, act)}
                                  size="small"
                                />
                              </TableCell>
                            ))}
                            {isCustomSelected && (
                              <TableCell align="center">
                                <Checkbox
                                  checked={allChecked}
                                  indeterminate={someChecked}
                                  disabled={!canEditCustom}
                                  onChange={(e) =>
                                    handleToggleAllModuleActions(mod, e.target.checked)
                                  }
                                  size="small"
                                  color="secondary"
                                />
                              </TableCell>
                            )}
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            {canCreateCustom && (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
                    Create Custom Role
                  </Typography>
                  <Box component="form" onSubmit={handleCreateRole}>
                    <Stack spacing={2}>
                      <TextField
                        label="Custom Role Name"
                        placeholder="e.g. Senior Calling Executive"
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
                        Create & Customize Role
                      </Button>
                    </Stack>
                  </Box>
                </CardContent>
              </Card>
            )}

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
                  Custom Roles ({customRoles.length})
                </Typography>
                <Stack spacing={1}>
                  {customRoles.map((role) => {
                    const isSelected = selectedCustomRole?._id === role._id
                    return (
                      <Stack
                        key={role._id}
                        direction="row"
                        sx={{
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1,
                          p: 1,
                          borderRadius: 1.5,
                          bgcolor: isSelected ? 'rgba(249, 115, 22, 0.08)' : 'transparent',
                          border: '1px solid',
                          borderColor: isSelected ? 'rgba(249, 115, 22, 0.4)' : 'divider',
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                            {role.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                            Base: {role.baseRole.replace('_', ' ')} ·{' '}
                            {role.branchLevelOnly ? 'Branch Scope' : 'Company Scope'}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                          <Button
                            size="small"
                            startIcon={<EditIcon sx={{ fontSize: 14 }} />}
                            onClick={() => handleSelectRoleKey(`custom:${role._id}`)}
                          >
                            Edit
                          </Button>
                          {canDeleteCustom && (
                            <Button
                              size="small"
                              color="error"
                              onClick={async () => {
                                setError('')
                                try {
                                  await rolesApi.deleteCustom(role._id)
                                  if (selectedRoleKey === `custom:${role._id}`) {
                                    setSelectedRoleKey('company_admin')
                                    setDraftCustom(null)
                                  }
                                  setSuccess(`Custom role "${role.name}" deleted.`)
                                  await loadRoles()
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
                    )
                  })}
                  {customRoles.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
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
