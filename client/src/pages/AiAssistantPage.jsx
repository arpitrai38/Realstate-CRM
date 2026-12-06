import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import { aiApi, leadsApi, propertiesApi } from '../api/client.js'

export default function AiAssistantPage() {
  const [tab, setTab] = useState(0)
  const [leads, setLeads] = useState([])
  const [properties, setProperties] = useState([])

  // NL Search
  const [nlQuery, setNlQuery] = useState('')
  const [nlResult, setNlResult] = useState(null)

  // Lead Insights
  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [insights, setInsights] = useState(null)

  // Content Studio
  const [draftMode, setDraftMode] = useState('sales_message')
  const [draftPropId, setDraftPropId] = useState('')
  const [transcript, setTranscript] = useState('')
  const [generatedText, setGeneratedText] = useState('')

  // Chat
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [error, setError] = useState('')

  const loadContext = useCallback(async () => {
    try {
      const [leadList, propList] = await Promise.all([
        leadsApi.list().catch(() => []),
        propertiesApi.list().catch(() => []),
      ])
      setLeads(leadList)
      setProperties(propList)
      if (leadList.length > 0) setSelectedLeadId((prev) => prev || leadList[0]._id)
      if (propList.length > 0) setDraftPropId((prev) => prev || propList[0]._id)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadContext()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadContext])

  const handleNlSearch = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await aiApi.nlSearch(nlQuery)
      setNlResult(res)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleAnalyzeLead = async () => {
    if (!selectedLeadId) return
    setError('')
    try {
      const res = await aiApi.getLeadInsights(selectedLeadId)
      setInsights(res)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleGenerateDraft = async () => {
    setError('')
    try {
      const res = await aiApi.generateMessage({
        mode: draftMode,
        leadId: selectedLeadId || undefined,
        propertyId: draftPropId || undefined,
        transcript,
      })
      setGeneratedText(res.text)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleChat = async (e) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    const question = chatInput
    setError('')
    setChatInput('')
    try {
      const res = await aiApi.chat(question)
      setChatHistory((prev) => [...prev, { q: question, a: res.reply }])
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <SmartToyIcon color="primary" />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            AI-Powered Sales Assistant
          </Typography>
        </Stack>
      </Box>

      <Alert severity="info">
        AI recommendations and generated messages should be reviewed before sending to customers or taking financial actions.
      </Alert>

      {error && <Alert severity="error">{error}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        <Tab label="Lead Scoring & Property Match" />
        <Tab label="Natural Language Search" />
        <Tab label="Message & Call Summary Studio" />
        <Tab label="AI CRM Chatbot" />
      </Tabs>

      {tab === 0 && (
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2.5}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  size="small"
                  label="Select Lead"
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  sx={{ minWidth: { xs: '100%', sm: 280 } }}
                >
                  {leads.map((l) => (
                    <MenuItem key={l._id} value={l._id}>
                      {l.name} ({l.leadCode}) — {l.status}
                    </MenuItem>
                  ))}
                </TextField>
                <Button variant="contained" onClick={handleAnalyzeLead} disabled={!selectedLeadId}>
                  Analyze Lead & Match Properties
                </Button>
              </Stack>

              {insights && (
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Box sx={{ p: 2.5, borderRadius: 2.5, bgcolor: 'background.default' }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          AI Score: {insights.intelligence.leadScore}/100
                        </Typography>
                        <Chip
                          size="small"
                          label={insights.intelligence.detectedPriority}
                          color={insights.intelligence.detectedPriority === 'Hot' ? 'error' : 'warning'}
                        />
                      </Stack>
                      <Typography variant="body2" sx={{ mb: 1.5 }}>{insights.intelligence.summary}</Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Suggested Next Action:</Typography>
                      <Typography variant="body2" sx={{ color: 'primary.main' }}>
                        {insights.intelligence.suggestedNextAction}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, md: 7 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
                      Top Matched Properties
                    </Typography>
                    <Stack spacing={1.25}>
                      {insights.recommendations.map((rec) => (
                        <Box key={rec.property._id} sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>{rec.property.title}</Typography>
                            <Chip size="small" color="success" label={`${rec.matchScore}% Match`} />
                          </Stack>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            ₹{Number(rec.property.price).toLocaleString('en-IN')} · {rec.property.location}
                            {rec.reasons.length > 0 ? ` · ${rec.reasons.join(', ')}` : ''}
                          </Typography>
                        </Box>
                      ))}
                      {insights.recommendations.length === 0 && (
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>No available properties to match yet.</Typography>
                      )}
                    </Stack>
                  </Grid>
                </Grid>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2}>
              <Box component="form" onSubmit={handleNlSearch}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    fullWidth
                    size="small"
                    label='Try: "3 BHK flat in Gomti Nagar under 90 lakhs"'
                    value={nlQuery}
                    onChange={(e) => setNlQuery(e.target.value)}
                  />
                  <Button type="submit" variant="contained">AI Search</Button>
                </Stack>
              </Box>
              {nlResult && (
                <>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Interpreted Filters: {JSON.stringify(nlResult.interpretedFilters)}
                  </Typography>
                  <Grid container spacing={2}>
                    {nlResult.results.map((p) => (
                      <Grid size={{ xs: 12, sm: 6, md: 4 }} key={p._id}>
                        <Box sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{p.title}</Typography>
                          <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 700 }}>
                            ₹{Number(p.price).toLocaleString('en-IN')}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {p.bhk} BHK · {p.location}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField select size="small" fullWidth label="Content Mode" value={draftMode} onChange={(e) => setDraftMode(e.target.value)}>
                    <MenuItem value="sales_message">Sales Message</MenuItem>
                    <MenuItem value="follow_up">Follow-up Message</MenuItem>
                    <MenuItem value="email">Email Draft</MenuItem>
                    <MenuItem value="call_summary">Call Transcript Summary</MenuItem>
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField select size="small" fullWidth label="Lead" value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)}>
                    <MenuItem value="">None</MenuItem>
                    {leads.map((l) => (
                      <MenuItem key={l._id} value={l._id}>{l.name}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField select size="small" fullWidth label="Property" value={draftPropId} onChange={(e) => setDraftPropId(e.target.value)}>
                    <MenuItem value="">None</MenuItem>
                    {properties.map((p) => (
                      <MenuItem key={p._id} value={p._id}>{p.title}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
              {draftMode === 'call_summary' && (
                <TextField
                  multiline
                  rows={3}
                  label="Paste call transcript or meeting notes..."
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                />
              )}
              <Button variant="contained" onClick={handleGenerateDraft} sx={{ alignSelf: 'flex-start' }}>
                Generate Draft
              </Button>
              {generatedText && (
                <TextField multiline rows={5} fullWidth value={generatedText} onChange={(e) => setGeneratedText(e.target.value)} />
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {tab === 3 && (
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2}>
              <Stack spacing={1.5} sx={{ maxHeight: 340, overflowY: 'auto' }}>
                {chatHistory.map((item, idx) => (
                  <Box key={idx}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>You: {item.q}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>{item.a}</Typography>
                    <Divider sx={{ mt: 1 }} />
                  </Box>
                ))}
                {chatHistory.length === 0 && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Ask anything about your CRM inventory, hot leads, or property recommendations.
                  </Typography>
                )}
              </Stack>
              <Box component="form" onSubmit={handleChat}>
                <Stack direction="row" spacing={1.5}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Ask EstateFlow AI..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <Button type="submit" variant="contained">Send</Button>
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}
