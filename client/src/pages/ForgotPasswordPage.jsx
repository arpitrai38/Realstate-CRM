import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { authApi } from '../api/client.js'
import PasswordStrengthField from '../components/PasswordStrengthField.jsx'
import { getPasswordPolicyError } from '../utils/passwordPolicy.js'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState('request')

  const handleRequestReset = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      const res = await authApi.forgotPassword(email)
      setMessage(
        res.resetTokenPreview
          ? `${res.message} Dev preview token: ${res.resetTokenPreview}`
          : res.message,
      )
      if (res.resetTokenPreview) {
        setToken(res.resetTokenPreview)
      }
      setStep('reset')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    const pwError = getPasswordPolicyError(newPassword, 'New password')
    if (pwError) {
      setError(pwError)
      return
    }
    try {
      const res = await authApi.resetPassword({ token, newPassword })
      setMessage(res.message)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: { xs: 1.5, sm: 2 } }}>
      <Container maxWidth="xs">
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Reset Password
              </Typography>
              {error && <Alert severity="error">{error}</Alert>}
              {message && <Alert severity="info">{message}</Alert>}

              {step === 'request' ? (
                <Box component="form" onSubmit={handleRequestReset}>
                  <Stack spacing={2}>
                    <TextField
                      label="Account Email"
                      type="email"
                      required
                      fullWidth
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <Button type="submit" variant="contained">
                      Request Reset Token
                    </Button>
                  </Stack>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleReset}>
                  <Stack spacing={2}>
                    <TextField
                      label="Reset Token"
                      required
                      fullWidth
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                    />
                    <PasswordStrengthField
                      label="New Password"
                      autoComplete="new-password"
                      required
                      fullWidth
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <Button type="submit" variant="contained">
                      Update Password
                    </Button>
                  </Stack>
                </Box>
              )}

              <Link component={RouterLink} to="/login" variant="body2">
                Back to Sign In
              </Link>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
