import { useState } from 'react'
import {
  Box,
  Chip,
  IconButton,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { evaluatePasswordStrength } from '../utils/passwordPolicy.js'

export default function PasswordStrengthField({
  value = '',
  onChange,
  showRules = true,
  helperText,
  inputProps,
  ...textFieldProps
}) {
  const [visible, setVisible] = useState(false)
  const evaluation = evaluatePasswordStrength(value)
  const hasValue = Boolean(String(value || '').length)

  return (
    <Box>
      <TextField
        {...textFieldProps}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        helperText={
          hasValue && evaluation.hasSpaces
            ? 'Spaces are not allowed in passwords.'
            : helperText
        }
        error={Boolean(textFieldProps.error || (hasValue && evaluation.hasSpaces))}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  edge="end"
                  onClick={() => setVisible((prev) => !prev)}
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {visible ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          },
          ...(inputProps ? { htmlInput: inputProps } : {}),
        }}
      />

      {showRules && (
        <Stack spacing={0.75} sx={{ mt: 1 }}>
          {hasValue && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <LinearProgress
                variant="determinate"
                value={evaluation.percent}
                sx={{
                  flex: 1,
                  height: 6,
                  borderRadius: 99,
                  bgcolor: '#e2e8f0',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 99,
                    bgcolor: evaluation.hasSpaces ? '#ef4444' : evaluation.color,
                  },
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: evaluation.hasSpaces ? '#ef4444' : evaluation.color,
                  minWidth: 46,
                  textAlign: 'right',
                }}
              >
                {evaluation.hasSpaces ? 'Invalid' : evaluation.strengthLabel}
              </Typography>
            </Stack>
          )}

          <Stack direction="row" spacing={0.6} sx={{ flexWrap: 'wrap' }} useFlexGap>
            {evaluation.checks.map((rule) => (
              <Chip
                key={rule.key}
                size="small"
                icon={
                  rule.passed ? (
                    <CheckCircleIcon sx={{ fontSize: 13, color: '#059669 !important' }} />
                  ) : (
                    <RadioButtonUncheckedIcon sx={{ fontSize: 13, color: '#94a3b8 !important' }} />
                  )
                }
                label={rule.label}
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  bgcolor: rule.passed ? '#ecfdf5' : '#f8fafc',
                  color: rule.passed ? '#065f46' : '#64748b',
                  border: `1px solid ${rule.passed ? '#a7f3d0' : '#e2e8f0'}`,
                }}
              />
            ))}
          </Stack>
        </Stack>
      )}
    </Box>
  )
}
