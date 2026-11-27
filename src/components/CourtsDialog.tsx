import { useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Popover from '@mui/material/Popover'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import ToggleButton from '@mui/material/ToggleButton'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { fetchEventPairs, type EventFormatConfig, type EventPairsResponse, type Participant } from '../api'
import { useSunsetUser } from '../userContext'
import { PULL_REFRESH_THRESHOLD, usePullToRefresh } from '../usePullToRefresh'
import { CourtPlayer } from './CourtPlayer'

const COURT_SIZES = [4, 5] as const

type EventFormatType = 'ladder' | 'king' | 'unknown'

function eventFormatType(description: string | undefined): EventFormatType {
  const d = description?.toLowerCase() ?? ''
  if (d.includes('climb the ladder format')) return 'ladder'
  if (d.includes('king of the court')) return 'king'
  return 'unknown'
}

function isFixedPairs(formatConfig: EventFormatConfig | string | null | undefined): boolean {
  if (!formatConfig) return false
  if (typeof formatConfig === 'string') {
    try {
      return (JSON.parse(formatConfig) as EventFormatConfig).pairingStrategy === 'FIXED_PAIRS'
    } catch {
      return formatConfig.includes('FIXED_PAIRS')
    }
  }
  return formatConfig.pairingStrategy === 'FIXED_PAIRS'
}

export function CourtsDialog({ open, participants, waitlistCount, description, eventId, formatConfig, onClose, onRefresh }: { open: boolean; participants: Participant[]; waitlistCount: number | undefined; description: string | undefined; eventId?: string; formatConfig?: EventFormatConfig | string | null; onClose: () => void; onRefresh?: () => unknown }) {
  const { user } = useSunsetUser()
  const fixedPairs = isFixedPairs(formatConfig)
  const format = eventFormatType(description)
  const [courtSize, setCourtSize] = useState<number | 'pairs'>(() => (fixedPairs ? 'pairs' : (format === 'king' ? 5 : 4)))
  const [showFormatInfo, setShowFormatInfo] = useState(false)
  const formatAnchor = useRef<HTMLDivElement>(null)

  const { data: pairs, error: pairsError, isFetching: pairsFetching, refetch: refetchPairs } = useQuery<EventPairsResponse>({
    queryKey: ['eventPairs', eventId],
    queryFn: () => fetchEventPairs(eventId!),
    enabled: fixedPairs && !!eventId,
    retry: false,
  })

  const handleRefresh = async () => {
    await onRefresh?.()
    if (fixedPairs && eventId) await refetchPairs()
  }
  const { containerRef, pullDistance, isRefreshing } = usePullToRefresh(() => void handleRefresh())
  const indicatorHeight = isRefreshing ? 32 : pullDistance
  const pullHint = isRefreshing
    ? 'Refreshing…'
    : pullDistance >= PULL_REFRESH_THRESHOLD
      ? 'Release to refresh'
      : 'Pull down to refresh'

  const sorted = useMemo(
    () => [...participants].sort((a, b) => (b.user?.elo ?? 0) - (a.user?.elo ?? 0)),
    [participants],
  )

  const courts = useMemo(() => {
    const groups: Participant[][] = []
    const size = courtSize === 'pairs' ? 4 : courtSize
    for (let i = 0; i < sorted.length; i += size) {
      groups.push(sorted.slice(i, i + size))
    }
    return groups
  }, [sorted, courtSize])

  const myCourtIndex = user != null ? courts.findIndex((court) => court.some((p) => p.userId === user.id)) : -1

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <div className="court-dialog-title-row">
          <span>Courts</span>
          <div className="court-dialog-title-chips">
            {waitlistCount != null && (
              <Chip label={`Waitlist: ${waitlistCount}`} size="small" color="warning" data-testid="waitlist-count" />
            )}
            <Chip
              label={format}
              size="small"
              ref={formatAnchor}
              data-testid="event-format-indicator"
              onClick={() => setShowFormatInfo((v) => !v)}
            />
          </div>
          <Popover
            open={showFormatInfo}
            anchorEl={formatAnchor.current}
            onClose={() => setShowFormatInfo(false)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          >
            <Typography sx={{ p: 2, maxWidth: 320, whiteSpace: 'pre-wrap' }} data-testid="event-format-description">
              {description?.trim() || 'No description'}
            </Typography>
          </Popover>
        </div>
      </DialogTitle>
      <DialogContent ref={containerRef} data-testid="courts-dialog-content">
        <div
          className="courts-pull-indicator"
          style={{ height: indicatorHeight }}
          data-testid="courts-refresh-indicator"
          aria-live="polite"
        >
          {indicatorHeight > 0 && (
            <>
              {isRefreshing ? <CircularProgress size={18} /> : <span className="courts-pull-arrow">&#8595;</span>}
              <span>{pullHint}</span>
            </>
          )}
        </div>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={courtSize}
          onChange={(_e, value) => { if (value != null) setCourtSize(value as number | 'pairs') }}
          aria-label="Players per court"
        >
          {fixedPairs && (
            <ToggleButton value="pairs" data-testid="court-size-pairs">
              Pairs
            </ToggleButton>
          )}
          {COURT_SIZES.map((size) => (
            <ToggleButton key={size} value={size} data-testid={`court-size-${size}`}>
              {size} per court
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {courtSize === 'pairs' ? (
          <div className="pairs-section" data-testid="pairs">
            {pairsFetching && (
              <div className="pairs-loading">
                <CircularProgress size={24} data-testid="pairs-loading" />
              </div>
            )}
            {pairsError && (
              <div data-testid="pairs-error" className="pairs-error">
                Failed to load pairs: {pairsError instanceof Error ? pairsError.message : String(pairsError)}
              </div>
            )}
            {pairs && (
              <>
                <table className="pairs-table" data-testid="pairs-table">
                  <thead>
                    <tr>
                      <th>Seed</th>
                      <th>Group</th>
                      <th>Players</th>
                      <th>Combined ELO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pairs.pairs.map((pair, i) => (
                      <tr key={pair.id} data-testid={`pair-${i + 1}`} className="pair-row">
                        <td data-testid="pair-seed">{pair.seed}</td>
                        <td data-testid="pair-group">{pair.group}</td>
                        <td>
                          {pair.players.map((p) => (
                            <div key={p.userId} className="pair-player" data-testid={`pair-player-${p.userId}`}>
                              <span className="pair-player-name">{p.name}</span>
                              <span className="pair-player-elo">{p.elo}</span>
                            </div>
                          ))}
                        </td>
                        <td data-testid="pair-combined-elo">{pair.combinedElo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="solo-section">
                  <Typography variant="subtitle2">Solo</Typography>
                  <pre className="solo-json" data-testid="solo-json">{JSON.stringify(pairs.solo, null, 2)}</pre>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="courts-grid">
            {courts.map((court, i) => (
              <div key={i} className={`court-card${i === myCourtIndex ? ' court-card-mine' : ''}`} data-testid={`court-${i + 1}`}>
                <div className="court-title">Court {i + 1}{i === myCourtIndex && <span className="court-mine-label"> mine</span>}</div>
                <ul className="court-players">
                  {court.map((p) => (
                    <CourtPlayer key={p.id} participant={p} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
