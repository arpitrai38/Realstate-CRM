import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import { Chip, IconButton, InputAdornment, TextField } from '@mui/material'

export default function ExecutiveSearchField({
  value = '',
  onChange,
  onClear,
  shortcut = '',
  inputRef,
  onKeyDown,
  autoFocus = false,
  fullWidth = true,
  sx,
  'aria-label': ariaLabel = 'Search',
}) {
  const hasValue = Boolean(String(value || '').length)

  const handleClear = () => {
    if (onClear) {
      onClear()
      return
    }
    if (onChange) {
      onChange({ target: { value: '' } })
    }
  }

  return (
    <TextField
      inputRef={inputRef}
      size="small"
      fullWidth={fullWidth}
      autoFocus={autoFocus}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      slotProps={{
        htmlInput: { 'aria-label': ariaLabel },
        input: {
          startAdornment: (
            <InputAdornment position="start" sx={{ mr: 1 }}>
              <SearchIcon
                sx={{
                  fontSize: 18,
                  color: '#ffffff',
                  p: 0.55,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  boxShadow: '0 2px 8px rgba(249, 115, 22, 0.28)',
                  width: 28,
                  height: 28,
                }}
              />
            </InputAdornment>
          ),
          endAdornment: (hasValue || shortcut) && (
            <InputAdornment position="end" sx={{ gap: 0.5 }}>
              {hasValue && (
                <IconButton
                  size="small"
                  onClick={handleClear}
                  aria-label="Clear search"
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: '#fff7ed',
                    color: '#ea580c',
                    '&:hover': { bgcolor: '#ffedd5', color: '#c2410c' },
                  }}
                >
                  <CloseIcon sx={{ fontSize: 14 }} />
                </IconButton>
              )}
              {shortcut && (
                <Chip
                  size="small"
                  label={shortcut}
                  onClick={() => inputRef?.current?.focus()}
                  sx={{
                    height: 22,
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    color: '#ea580c',
                    bgcolor: '#fff7ed',
                    border: '1px solid #fed7aa',
                    cursor: 'pointer',
                  }}
                />
              )}
            </InputAdornment>
          ),
        },
      }}
      sx={{
        '& .MuiOutlinedInput-root': {
          bgcolor: '#ffffff',
          borderRadius: 99,
          pl: 0.85,
          pr: 1.25,
          minHeight: 40,
          fontSize: '0.875rem',
          fontWeight: 500,
          color: '#0f172a',
          boxShadow: '0 2px 10px rgba(249, 115, 22, 0.08)',
          transition: 'box-shadow 0.18s ease, border-color 0.18s ease',
          '& fieldset': {
            borderColor: '#fed7aa',
            borderWidth: '1.5px',
          },
          '&:hover': {
            boxShadow: '0 4px 14px rgba(249, 115, 22, 0.12)',
            '& fieldset': {
              borderColor: '#f97316',
            },
          },
          '&.Mui-focused': {
            boxShadow: '0 0 0 3px rgba(249, 115, 22, 0.16), 0 4px 14px rgba(249, 115, 22, 0.12)',
            '& fieldset': {
              borderColor: '#ea580c',
              borderWidth: '1.5px',
            },
          },
        },
        ...sx,
      }}
    />
  )
}
