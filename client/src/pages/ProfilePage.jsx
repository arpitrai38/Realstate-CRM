import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import CameraAltIcon from '@mui/icons-material/CameraAlt'
import DeleteIcon from '@mui/icons-material/Delete'
import LockResetIcon from '@mui/icons-material/LockReset'
import SaveIcon from '@mui/icons-material/Save'
import { authApi, resolveAssetUrl } from '../api/client.js'
import PasswordStrengthField from '../components/PasswordStrengthField.jsx'
import { useAuth } from '../context/useAuth.js'
import { getPasswordPolicyError } from '../utils/passwordPolicy.js'

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  company_admin: 'Company Admin',
  branch_manager: 'Branch Manager',
  sales_manager: 'Sales Manager',
  sales_executive: 'Sales Executive',
  accountant: 'Accountant',
  customer: 'Customer',
}

export default function ProfilePage() {
  const { user, company, refreshMe } = useAuth()
  const [profileMeta, setProfileMeta] = useState(null)
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    department: '',
    designation: '',
    city: '',
    address: '',
    preferredLocation: '',
    preferredPropertyType: '',
  })
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPw, setSavingPw] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [removingPhoto, setRemovingPhoto] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadFullProfile = useCallback(async () => {
    try {
      const res = await refreshMe()
      setProfileMeta(res?.profile || null)
      setForm({
        name: res?.user?.name || '',
        email: res?.user?.email || '',
        phone: res?.user?.phone || '',
        department: res?.profile?.department || '',
        designation: res?.profile?.designation || '',
        city: res?.profile?.city || '',
        address: res?.profile?.address || '',
        preferredLocation: res?.profile?.preferredLocation || '',
        preferredPropertyType: res?.profile?.preferredPropertyType || '',
      })
    } catch (err) {
      setError(err.message)
    }
  }, [refreshMe])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFullProfile()
    }, 0)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSavingProfile(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
      }
      if (isStaff) {
        payload.department = form.department
        payload.designation = form.designation
      }
      if (isCustomer) {
        payload.city = form.city
        payload.address = form.address
        payload.preferredLocation = form.preferredLocation
        payload.preferredPropertyType = form.preferredPropertyType
      }
      const res = await authApi.updateProfile(payload)
      setProfileMeta(res.profile || null)
      await refreshMe()
      setSuccess(res.message || 'Profile updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setSuccess('')
    setUploadingPhoto(true)
    try {
      await authApi.uploadAvatar(file)
      await refreshMe()
      setSuccess('Profile photo updated.')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setError('')
    setSuccess('')
    setRemovingPhoto(true)
    try {
      await authApi.removeAvatar()
      await refreshMe()
      setSuccess('Profile photo removed.')
    } catch (err) {
      setError(err.message)
    } finally {
      setRemovingPhoto(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const pwError = getPasswordPolicyError(pwForm.newPassword, 'New password')
    if (pwError) {
      setError(pwError)
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setError('New password and confirm password do not match.')
      return
    }
    setSavingPw(true)
    try {
      const res = await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      })
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setSuccess(res.message || 'Password updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingPw(false)
    }
  }

  const isCustomer = user?.role === 'customer'
  const isStaff = user?.role && !['super_admin', 'customer'].includes(user.role)

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          My Profile
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant="outlined">
            <CardContent sx={{ p: { xs: 2.5, sm: 3 }, textAlign: 'center' }}>
              <Stack spacing={2} sx={{ alignItems: 'center' }}>
                <Avatar
                  src={resolveAssetUrl(user?.avatarUrl) || undefined}
                  sx={{
                    width: 96,
                    height: 96,
                    fontSize: '2rem',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    boxShadow: '0 8px 20px rgba(249, 115, 22, 0.25)',
                  }}
                >
                  {user?.name?.[0] || 'U'}
                </Avatar>

                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {user?.name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {user?.email}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap' }} useFlexGap>
                  <Chip
                    size="small"
                    color="primary"
                    label={ROLE_LABELS[user?.role] || user?.role}
                  />
                  {company && (
                    <Chip size="small" variant="outlined" label={company.name} />
                  )}
                  {profileMeta?.employeeCode && (
                    <Chip size="small" variant="outlined" label={profileMeta.employeeCode} />
                  )}
                  {profileMeta?.customerCode && (
                    <Chip size="small" variant="outlined" label={profileMeta.customerCode} />
                  )}
                </Stack>

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap' }} useFlexGap>
                  <Button
                    component="label"
                    variant="outlined"
                    size="small"
                    startIcon={<CameraAltIcon />}
                    disabled={uploadingPhoto || removingPhoto}
                  >
                    {uploadingPhoto ? 'Uploading...' : user?.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    <input type="file" hidden accept="image/*" onChange={handleAvatarChange} />
                  </Button>
                  {user?.avatarUrl && (
                    <Button
                      variant="outlined"
                      color="error"
                      size="small"
                      startIcon={<DeleteIcon />}
                      disabled={uploadingPhoto || removingPhoto}
                      onClick={handleRemoveAvatar}
                    >
                      {removingPhoto ? 'Removing...' : 'Remove Photo'}
                    </Button>
                  )}
                </Stack>

                <Divider sx={{ width: '100%' }} />

                <Stack spacing={0.75} sx={{ width: '100%', textAlign: 'left' }}>
                  {profileMeta?.branchId?.name && (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Branch: <strong>{profileMeta.branchId.name} ({profileMeta.branchId.city})</strong>
                    </Typography>
                  )}
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Last Login:{' '}
                    <strong>
                      {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('en-IN') : 'Active Session'}
                    </strong>
                  </Typography>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={3}>
            <Card variant="outlined">
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  Account Details
                </Typography>
                <Box component="form" onSubmit={handleSaveProfile}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Full Name"
                        required
                        fullWidth
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Email Address"
                        type="email"
                        required
                        fullWidth
                        value={form.email}
                        onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Phone Number"
                        fullWidth
                        value={form.phone}
                        onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </Grid>

                    {isStaff && profileMeta && (
                      <>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Department"
                            fullWidth
                            value={form.department}
                            onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Designation"
                            fullWidth
                            value={form.designation}
                            onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
                          />
                        </Grid>
                      </>
                    )}

                    {isCustomer && (
                      <>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="City"
                            fullWidth
                            value={form.city}
                            onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <TextField
                            label="Address"
                            fullWidth
                            value={form.address}
                            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Preferred Location"
                            fullWidth
                            value={form.preferredLocation}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, preferredLocation: e.target.value }))
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Preferred Property Type"
                            fullWidth
                            value={form.preferredPropertyType}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, preferredPropertyType: e.target.value }))
                            }
                          />
                        </Grid>
                      </>
                    )}

                    <Grid size={{ xs: 12 }}>
                      <Button
                        type="submit"
                        variant="contained"
                        startIcon={<SaveIcon />}
                        disabled={savingProfile}
                        sx={{
                          background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                        }}
                      >
                        {savingProfile ? 'Saving...' : 'Save Profile'}
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  Change Password
                </Typography>
                <Box component="form" autoComplete="off" onSubmit={handlePasswordChange}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <PasswordStrengthField
                        label="Current Password"
                        showRules={false}
                        autoComplete="new-password"
                        required
                        fullWidth
                        value={pwForm.currentPassword}
                        onChange={(e) =>
                          setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                        }
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <PasswordStrengthField
                        label="New Password"
                        autoComplete="new-password"
                        required
                        fullWidth
                        value={pwForm.newPassword}
                        onChange={(e) =>
                          setPwForm((p) => ({ ...p, newPassword: e.target.value }))
                        }
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <PasswordStrengthField
                        label="Confirm New Password"
                        showRules={false}
                        autoComplete="new-password"
                        required
                        fullWidth
                        value={pwForm.confirmPassword}
                        onChange={(e) =>
                          setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))
                        }
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Button
                        type="submit"
                        variant="outlined"
                        startIcon={<LockResetIcon />}
                        disabled={savingPw}
                      >
                        {savingPw ? 'Updating...' : 'Update Password'}
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  )
}
