export const TYPEWRITER_FRAME_INTERVAL_MS = 1000 / 30
const TYPEWRITER_MIN_CHARS_PER_FRAME = 3
const TYPEWRITER_DECAY_DIVISOR = 18

export function typewriterCharsPerFrame(remaining) {
  return Math.max(
    TYPEWRITER_MIN_CHARS_PER_FRAME,
    Math.ceil(remaining / TYPEWRITER_DECAY_DIVISOR)
  )
}

export function splitNdjsonBuffer(buffer, done) {
  const lines = buffer.split('\n')
  const rest = done ? '' : lines.pop() || ''
  return { lines: lines.filter((line) => line.trim()), rest }
}

export function isAuthFailure(errorOrStatus) {
  const status =
    typeof errorOrStatus === 'number'
      ? errorOrStatus
      : errorOrStatus?.response?.status
  return status === 401 || status === 403
}

function messageSortTime(createdAt) {
  if (createdAt == null) return null
  const t = new Date(createdAt).getTime()
  return Number.isFinite(t) ? t : null
}

export function sortMessagesChronologically(list) {
  return [...list].sort((a, b) => {
    const ta = messageSortTime(a.created_at)
    const tb = messageSortTime(b.created_at)
    if (ta != null && tb != null && ta !== tb) return ta - tb
    if (ta != null && tb == null) return -1
    if (ta == null && tb != null) return 1
    return String(a.id).localeCompare(String(b.id), undefined, { numeric: true })
  })
}

export function normalizeMessagesApiPayload(raw) {
  if (raw == null) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'object' && Array.isArray(raw.messages)) return raw.messages
  return []
}

export function normalizeStructuredResponse(structuredResponse) {
  if (!structuredResponse || typeof structuredResponse !== 'object') return structuredResponse
  if (structuredResponse.follow_up_prompts !== undefined) return structuredResponse
  if (structuredResponse.follow_up_questions !== undefined) {
    return { ...structuredResponse, follow_up_prompts: structuredResponse.follow_up_questions }
  }
  return structuredResponse
}

export function summarizeErrorPayload(body, maxLen = 600) {
  if (body == null || body === '') return ''
  try {
    const s = typeof body === 'string' ? body.trim() : JSON.stringify(body)
    if (!s) return ''
    return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s
  } catch {
    const s = String(body).trim()
    return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s
  }
}

export function chatbotError(message) {
  return new Error(`[Chatbot] ${message}`)
}

export function sameThreadId(a, b) {
  if (a == null || b == null) return false
  return String(a) === String(b)
}
