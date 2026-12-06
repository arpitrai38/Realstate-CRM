import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import StarIcon from '@mui/icons-material/Star'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import { Link as RouterLink } from 'react-router-dom'

function getGreeting(hr) {
  if (hr < 12) return 'Good Morning'
  if (hr < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export function HeroWelcomeBanner({
  userName,
  subtitle,
  growthLabel = 'Workspace Status',
  growthValue = '0 Active',
  growthSub = 'Live database metrics',
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const nowStr = now.toLocaleString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <Box
      sx={{
        position: 'relative',
        borderRadius: 4,
        overflow: 'hidden',
        border: '1px solid #e8ecf3',
        bgcolor: '#f8fafc',
        backgroundImage: 'url(/images/hero-villa.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'right center',
        minHeight: { xs: 185, md: 196 },
        display: 'flex',
        alignItems: 'center',
        boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: {
            xs: 'linear-gradient(180deg, rgba(248,250,255,0.95) 0%, rgba(248,250,255,0.88) 60%, rgba(15,23,42,0.55) 100%)',
            md: 'linear-gradient(90deg, rgba(248,250,255,0.97) 0%, rgba(248,250,255,0.92) 42%, rgba(248,250,255,0.22) 74%, rgba(15,23,42,0.25) 100%)',
          },
        }}
      />

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2.5, position: 'relative', zIndex: 1, width: '100%', p: { xs: 2.5, sm: 3.25 } }}
      >
        <Box sx={{ maxWidth: 520 }}>
          <Typography
            variant="h4"
            sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '1.45rem', sm: '1.85rem' }, lineHeight: 1.2 }}
          >
            <Box component="span" sx={{ mr: 1 }}>👋</Box>
            {getGreeting(now.getHours())},{' '}
            <Box component="span" sx={{ color: '#ea580c' }}>
              {userName || 'Admin'}!
            </Box>
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569', mt: 0.75, fontWeight: 500 }}>
            {subtitle}
          </Typography>
          <Chip
            size="small"
            icon={<CalendarTodayIcon sx={{ fontSize: 13 }} />}
            label={nowStr}
            sx={{
              mt: 1.75,
              maxWidth: '100%',
              bgcolor: 'rgba(255,255,255,0.88)',
              border: '1px solid #e2e8f0',
              color: '#334155',
              fontWeight: 600,
              backdropFilter: 'blur(6px)',
              '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' },
            }}
          />
        </Box>

        <Box
          sx={{
            p: 2,
            minWidth: { xs: '100%', sm: 230 },
            borderRadius: 3,
            bgcolor: 'rgba(15, 23, 42, 0.86)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.14)',
            color: 'white',
            boxShadow: '0 14px 30px rgba(15, 23, 42, 0.25)',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
            <Box
              sx={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                bgcolor: 'rgba(245, 158, 11, 0.2)',
                color: '#fbbf24',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <StarIcon sx={{ fontSize: 14 }} />
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.82)', fontWeight: 600 }}>
              {growthLabel}
            </Typography>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 1.5 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                {growthValue}
              </Typography>
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                {growthSub}
              </Typography>
            </Box>
            <Box sx={{ width: 42, height: 34, display: 'grid', placeItems: 'center', borderRadius: 1.5, bgcolor: 'rgba(16,185,129,0.16)', color: '#34d399' }}>
              <TrendingUpIcon fontSize="small" />
            </Box>
          </Stack>
        </Box>
      </Stack>
    </Box>
  )
}

export function SparklineKpiCard({
  label,
  value,
  sub,
  icon,
  accentColor = '#f97316',
  iconBg = '#fff7ed',
  trendValues = [],
}) {
  const gradId = `spark-${label.replace(/[^a-zA-Z0-9]/g, '')}`
  const vals = trendValues.length >= 2 ? trendValues : [0, 0, 0, 0, 0, 0]
  const maxVal = Math.max(0, ...vals)

  const pts = vals.map((v, idx) => {
    const x = Math.round(4 + (idx * 114) / Math.max(1, vals.length - 1))
    const y = maxVal > 0 ? Math.round(40 - (v / maxVal) * 32) : 40
    return { x, y }
  })
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} 48 L ${pts[0].x} 48 Z`

  return (
    <Card variant="outlined" sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.25 }, pb: '16px !important' }}>
        <Stack direction="row" spacing={1.75} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2.75,
              bgcolor: iconBg,
              color: accentColor,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
          <Box sx={{ minWidth: 0, flexGrow: 1, zIndex: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block' }} noWrap>
              {label}
            </Typography>
            <Typography
              sx={{
                mt: 0.25,
                fontSize: { xs: '1.35rem', sm: '1.55rem' },
                fontWeight: 800,
                lineHeight: 1.2,
                color: '#0f172a',
              }}
            >
              {value}
            </Typography>
            <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700, display: 'block', mt: 0.4 }}>
              {sub}
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ position: 'absolute', right: 0, bottom: 0, width: 112, height: 46, opacity: 0.85, pointerEvents: 'none' }}>
          <svg viewBox="0 0 120 48" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Box>
      </CardContent>
    </Card>
  )
}

export function SalesAnalyticsChartCard({ title = 'Sales Analytics', series = [] }) {
  const hasAnyRevenue = series.some((d) => (Number(d.revenue) || 0) > 0)
  const [metricOverride, setMetricOverride] = useState(null)
  const metric = metricOverride || (hasAnyRevenue ? 'revenue' : 'activity')

  const chartData =
    series.length > 0
      ? series.map((d) => ({
          m: d.label,
          v:
            metric === 'revenue'
              ? Number(d.revenue) || 0
              : (Number(d.leads) || 0) + (Number(d.bookings) || 0) + (Number(d.companies) || 0),
        }))
      : [
          { m: 'M1', v: 0 },
          { m: 'M2', v: 0 },
          { m: 'M3', v: 0 },
          { m: 'M4', v: 0 },
          { m: 'M5', v: 0 },
          { m: 'Now', v: 0 },
        ]

  const maxVal = Math.max(0, ...chartData.map((d) => d.v))

  const fmtShort = (val) => {
    if (metric !== 'revenue') return String(val)
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`
    return `₹${val}`
  }

  const width = 400
  const height = 195
  const barW = 28
  const startX = 40
  const stepX = 62
  const chartBottom = 166
  const chartTop = 28

  const coords = chartData.map((item, idx) => {
    const x = startX + idx * stepX
    const barH = maxVal > 0 && item.v > 0 ? Math.max(12, Math.round((item.v / maxVal) * (chartBottom - chartTop))) : 4
    const y = chartBottom - barH
    return { ...item, x, y, barH }
  })

  const linePath = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y - 4}`).join(' ')

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }} useFlexGap>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
              <TrendingUpIcon fontSize="small" />
            </Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {title}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ bgcolor: '#f1f5f9', p: 0.4, borderRadius: 99 }}>
            {[
              ['revenue', 'Revenue'],
              ['activity', 'Activity'],
            ].map(([key, label]) => (
              <Button
                key={key}
                size="small"
                onClick={() => setMetricOverride(key)}
                sx={{
                  minHeight: 24,
                  py: 0.2,
                  px: 1.15,
                  borderRadius: 99,
                  fontSize: '0.7rem',
                  bgcolor: metric === key ? '#f97316' : 'transparent',
                  color: metric === key ? '#ffffff' : '#64748b',
                  '&:hover': { bgcolor: metric === key ? '#ea580c' : 'rgba(0,0,0,0.04)' },
                }}
              >
                {label}
              </Button>
            ))}
          </Stack>
        </Stack>

        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
            <defs>
              <linearGradient id="orangeBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#fed7aa" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((f) => {
              const gy = chartBottom - f * (chartBottom - chartTop)
              return <line key={f} x1="16" y1={gy} x2={width - 12} y2={gy} stroke="#f1f5f9" strokeDasharray="3 3" />
            })}
            {coords.map((p) => (
              <g key={p.m}>
                <rect
                  x={p.x - barW / 2}
                  y={p.y}
                  width={barW}
                  height={p.barH}
                  rx="4"
                  fill={p.v > 0 ? 'url(#orangeBarGrad)' : '#e2e8f0'}
                />
                <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
                  {fmtShort(p.v)}
                </text>
                <text x={p.x} y={height - 8} textAnchor="middle" fontSize="11" fill="#64748b">
                  {p.m}
                </text>
              </g>
            ))}
            <path d={linePath} fill="none" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            {coords.map((p) => (
              <circle key={`dot-${p.m}`} cx={p.x} cy={p.y - 4} r="3.8" fill="#ffffff" stroke="#3b82f6" strokeWidth="2" />
            ))}
          </svg>
        </Box>
        {maxVal === 0 && (
          <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
            No {metric === 'revenue' ? 'paid revenue' : 'activity'} recorded in the last 6 months yet.
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

const CITY_HOTSPOTS = [
  { name: 'Delhi', x: 108, y: 82 },
  { name: 'Noida', x: 118, y: 88 },
  { name: 'Gurgaon', x: 100, y: 92 },
  { name: 'Lucknow', x: 142, y: 96 },
  { name: 'Mumbai', x: 64, y: 168 },
  { name: 'Bengaluru', x: 104, y: 214 },
]

export function IndiaSalesMapCard({ cityStats = [] }) {
  const [mode, setMode] = useState('count')

  const sorted = [...cityStats].sort((a, b) => {
    if (mode === 'revenue') return (Number(b.revenue) || 0) - (Number(a.revenue) || 0)
    const aTotal = (Number(a.propertiesCount) || 0) + (Number(a.companiesCount) || 0)
    const bTotal = (Number(b.propertiesCount) || 0) + (Number(b.companiesCount) || 0)
    return bTotal - aTotal
  })

  const top = sorted[0] || null
  const getVal = (item) =>
    mode === 'revenue'
      ? Number(item?.revenue) || 0
      : (Number(item?.propertiesCount) || 0) + (Number(item?.companiesCount) || 0)

  const totalAll = sorted.reduce((s, item) => s + getVal(item), 0)
  const topVal = top ? getVal(top) : 0
  const sharePct = totalAll > 0 ? Math.round((topVal / totalAll) * 100) : 0
  const activeNames = sorted.map((c) => String(c.city || '').toLowerCase())

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }} useFlexGap>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
              <LocationOnIcon fontSize="small" />
            </Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              India Presence Map
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ bgcolor: '#f1f5f9', p: 0.4, borderRadius: 99 }}>
            {[
              ['count', 'Units'],
              ['revenue', 'Value'],
            ].map(([key, label]) => (
              <Button
                key={key}
                size="small"
                onClick={() => setMode(key)}
                sx={{
                  minHeight: 24,
                  py: 0.2,
                  px: 1.25,
                  borderRadius: 99,
                  fontSize: '0.7rem',
                  bgcolor: mode === key ? '#f97316' : 'transparent',
                  color: mode === key ? '#ffffff' : '#64748b',
                  '&:hover': { bgcolor: mode === key ? '#ea580c' : 'rgba(0,0,0,0.04)' },
                }}
              >
                {label}
              </Button>
            ))}
          </Stack>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: 'center', flexGrow: 1 }}>
          <Box sx={{ flex: { sm: 1 }, width: { xs: 140, sm: 'auto' }, minWidth: { xs: 'auto', sm: 120 }, maxWidth: { xs: 150, sm: 165 }, mx: { xs: 'auto', sm: 0 } }}>
            <svg viewBox="0 0 240 265" style={{ width: '100%', height: 'auto', display: 'block' }}>
              <path
                d="M 105 14 L 135 28 L 138 56 L 166 78 L 210 74 L 222 96 L 195 114 L 165 114 L 154 148 L 128 175 L 116 226 L 100 250 L 82 216 L 62 174 L 40 132 L 54 102 L 74 86 L 84 44 Z"
                fill="#f1ede8"
                stroke="#e2d9cf"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {CITY_HOTSPOTS.map((spot) => {
                const active = activeNames.some((c) => c.includes(spot.name.toLowerCase()))
                return (
                  <g key={spot.name}>
                    {active && <circle cx={spot.x} cy={spot.y} r={11} fill="#f97316" fillOpacity={0.28} />}
                    <circle
                      cx={spot.x}
                      cy={spot.y}
                      r={active ? 4.8 : 2.8}
                      fill={active ? '#f97316' : '#cbd5e1'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </g>
                )
              })}
            </svg>
          </Box>

          <Box sx={{ flex: 1, width: { xs: '100%', sm: 'auto' }, p: 1.5, borderRadius: 2.5, bgcolor: '#f8fafc', border: '1px solid #edf0f5', minWidth: 0 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>
              Top City
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.25 }} noWrap>
              {top ? top.city : 'No City Data'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#ea580c', fontWeight: 700, display: 'block', mb: 1 }}>
              {top
                ? mode === 'revenue'
                  ? `₹${Number(topVal).toLocaleString('en-IN')}`
                  : `${top.propertiesCount || 0} props · ${top.companiesCount || 0} cos`
                : 'Add cities to populate'}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={sharePct}
              sx={{
                height: 6,
                borderRadius: 99,
                bgcolor: '#e2e8f0',
                '& .MuiLinearProgress-bar': { bgcolor: '#10b981', borderRadius: 99 },
              }}
            />
            <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700, display: 'block', mt: 0.75 }}>
              {sharePct}% share of total
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function PromoUpgradeCard({ badge, title, subtitle, ctaLabel, ctaTo }) {
  return (
    <Box
      sx={{
        position: 'relative',
        height: '100%',
        minHeight: 245,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundImage: 'url(/images/promo-tower.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'right center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: 2.75,
        color: 'white',
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.16)',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(115deg, rgba(15, 23, 42, 0.96) 0%, rgba(15, 23, 42, 0.85) 58%, rgba(15, 23, 42, 0.25) 100%)',
        }}
      />
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Chip
          size="small"
          icon={<WorkspacePremiumIcon sx={{ color: '#fbbf24 !important', fontSize: 15 }} />}
          label={badge}
          sx={{
            bgcolor: 'rgba(245, 158, 11, 0.18)',
            color: '#fde68a',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            fontWeight: 700,
            mb: 1.75,
          }}
        />
        <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.25, mb: 0.75, maxWidth: 340 }}>
          {title}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)', display: 'block', maxWidth: 360, lineHeight: 1.5 }}>
          {subtitle}
        </Typography>
      </Box>

      <Box sx={{ position: 'relative', zIndex: 1, pt: 2 }}>
        <Button
          component={RouterLink}
          to={ctaTo}
          variant="contained"
          size="small"
          sx={{
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            color: '#ffffff',
            px: 2,
            borderRadius: 2.5,
            '&:hover': { background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)' },
          }}
        >
          {ctaLabel}
        </Button>
      </Box>
    </Box>
  )
}
