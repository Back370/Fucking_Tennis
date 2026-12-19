import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useHeadEvent, useHeadInput } from '../recognition/useHeadInput'

type Outcome = 'normal' | 'netIn' | 'lowShot' | 'miss'
type PlayerId = 0 | 1
type GameOverReason = 'caught' | 'matchComplete'

type BallPattern = {
  x: number
  y: number
}

type Flight = {
  startX: number
  startY: number
  startZ: number
  bounceX: number
  bounceY: number
  endX: number
  endY: number
  endZ: number
  t1: number
  t2: number
  v1: number
  h1: number
  v2: number
  h2: number
  netT: number | null
  netCounted: boolean
  outcome: Outcome
  hitter: PlayerId
  elapsed: number
  dropT: number | null
  dropX: number
  dropY: number
  dropZ: number
}

type BallView = {
  x: number
  y: number
  z: number
  shadowX: number
  shadowY: number
  scale: number
  isFarSide: boolean
}

type AllyView = {
  x: number
  y: number
  scale: number
}

type GameCutIn = {
  gamesWon: [number, number]
  winner: PlayerId
  gameNumber: number
}

type GameView = {
  ball: BallView
  ally: AllyView
  enemy: AllyView
  started: boolean
  cutIn: GameCutIn | null
  rally: number
  netHits: [number, number]
  points: [number, number]
  gamesWon: [number, number]
  gameNumber: number
  gauge: number
  score: number
  bestScore: number
  finished: boolean
  winner: PlayerId | null
  reason: GameOverReason | null
}

const GRAVITY = 9.8
const NET_HEIGHT = 0.914
const HIT_HEIGHT = 1
const FLIGHT_TIME = 1.2
const MAX_RALLY = 20
const POINT_PAUSE_DURATION = 1.5
const GAME_CUT_IN_DURATION = 2
const ALLY_MOVE_SPEED = 4.5
const POINTS_TO_WIN = 4
const MATCH_GAMES_TO_WIN = 2
const MAX_MATCH_GAMES = 3
const LOW_SHOT_PROBABILITY = 0.7
const NET_IN_PROBABILITY: [number, number] = [0.05, 0.35]
const GAUGE_THRESHOLD = 20
const GAUGE_GAIN_FACTOR = 0.1
const LOW_NET_GAUGE_GAIN_PER_SECOND = 6
const GAUGE_DECAY_PER_SECOND = 2
const LOW_NET_GAUGE_THRESHOLD = 0.7
const NEAR_MISS_CLEARANCE = 0.08
const NEAR_MISS_SCORE = 10
const TECHNICAL_POINTS = 1
const BEST_SCORE_KEY = 'bestScore'

const CAMERA_DISTANCE = 26.8
const HORIZON_HEIGHT = -0.093
const PERSPECTIVE_ROW = 14.6
const X_SCALE = 1.666
const Z_EXAGGERATION = 2.2
const BALL_NET_SCALE = 1.2
const BALL_VERTICAL_OFFSET = 0.03

const ballPattern: BallPattern[] = [
  { x: -3, y: 9 },
  { x: 3, y: -9 },
  { x: 3, y: 9 },
  { x: -3, y: -9 },
  { x: 0, y: 10 },
  { x: 0, y: -10 },
]

const START_POSITION = { x: 0, y: -10 }

const getHitter = (rally: number): PlayerId => (rally % 2) as PlayerId

const project = (point: { x: number; y: number; z: number }, width: number, height: number) => {
  const distance = point.y + CAMERA_DISTANCE
  const groundRow = (HORIZON_HEIGHT + PERSPECTIVE_ROW / distance) * height
  const pixelsPerMeter = (X_SCALE / distance) * width

  const screenX = width / 2 + point.x * pixelsPerMeter
  return {
    x: screenX,
    y: groundRow - point.z * pixelsPerMeter * Z_EXAGGERATION - height * BALL_VERTICAL_OFFSET,
    shadowX: screenX,
    shadowY: groundRow,
    scale: (BALL_NET_SCALE * CAMERA_DISTANCE) / distance,
  }
}

const decideOutcome = (rally: number): Outcome => {
  const hitter = getHitter(rally)

  if (rally >= MAX_RALLY - 1) return 'miss'
  if (hitter === 0 && Math.random() < LOW_SHOT_PROBABILITY) return 'lowShot'
  if (Math.random() < NET_IN_PROBABILITY[hitter]) return 'netIn'
  return 'normal'
}

const getTarget = (rally: number, outcome: Outcome): BallPattern => {
  const base = ballPattern[rally % ballPattern.length]
  if (outcome === 'miss') {
    return { ...base, y: base.y > 0 ? base.y + 3 : base.y - 3 }
  }
  return base
}

const netHeightOf = (outcome: Outcome): number => {
  if (outcome === 'netIn') return NET_HEIGHT + 0.04
  if (outcome === 'lowShot') return NET_HEIGHT - 0.25
  return NET_HEIGHT + 0.45
}

const createFlight = (
  from: { x: number; y: number },
  target: BallPattern,
  outcome: Outcome,
  hitter: PlayerId,
): Flight => {
  const ratio = outcome === 'miss' ? 0.92 : 0.7
  const bounceX = from.x + (target.x - from.x) * ratio
  const bounceY = from.y + (target.y - from.y) * ratio
  const t1 = FLIGHT_TIME * ratio
  const t2 = FLIGHT_TIME - t1

  let netT: number | null = null
  if (from.y * bounceY < 0) {
    netT = (t1 * (0 - from.y)) / (bounceY - from.y)
  }

  let h1 = 0.5 * GRAVITY
  if (netT !== null && netT * (t1 - netT) > 0) {
    const netZ = netHeightOf(outcome)
    h1 = (netZ - HIT_HEIGHT * (1 - netT / t1)) / (netT * (t1 - netT))
  }
  const v1 = (h1 * t1 * t1 - HIT_HEIGHT) / t1

  const h2 = 0.5 * GRAVITY
  const v2 = (HIT_HEIGHT + h2 * t2 * t2) / t2

  return {
    startX: from.x,
    startY: from.y,
    startZ: HIT_HEIGHT,
    bounceX,
    bounceY,
    endX: target.x,
    endY: target.y,
    endZ: HIT_HEIGHT,
    t1,
    t2,
    v1,
    h1,
    v2,
    h2,
    netT,
    netCounted: false,
    outcome,
    hitter,
    elapsed: 0,
    dropT: null,
    dropX: 0,
    dropY: 0,
    dropZ: 0,
  }
}

const positionAt = (flight: Flight): { x: number; y: number; z: number } => {
  if (flight.dropT !== null) {
    return {
      x: flight.dropX,
      y: flight.dropY,
      z: Math.max(0, flight.dropZ - 0.5 * GRAVITY * flight.dropT * flight.dropT),
    }
  }

  const time = flight.elapsed
  if (time < flight.t1) {
    const ratio = time / flight.t1
    return {
      x: flight.startX + (flight.bounceX - flight.startX) * ratio,
      y: flight.startY + (flight.bounceY - flight.startY) * ratio,
      z: Math.max(0, flight.startZ + flight.v1 * time - flight.h1 * time * time),
    }
  }

  const bounceTime = time - flight.t1
  const ratio = Math.min(bounceTime / flight.t2, 1)
  return {
    x: flight.bounceX + (flight.endX - flight.bounceX) * ratio,
    y: flight.bounceY + (flight.endY - flight.bounceY) * ratio,
    z: Math.max(0, flight.v2 * bounceTime - flight.h2 * bounceTime * bounceTime),
  }
}

export const useGame = (coatRef: RefObject<HTMLDivElement | null>) => {
  const input = useHeadInput()
  const [view, setView] = useState<GameView>({
    ball: { x: 0, y: 0, z: 0, shadowX: 0, shadowY: 0, scale: 1, isFarSide: false },
    ally: { x: 0, y: 0, scale: 1 },
    enemy: { x: 0, y: 0, scale: 1 },
    started: false,
    cutIn: null,
    rally: 1,
    netHits: [0, 0],
    points: [0, 0],
    gamesWon: [0, 0],
    gameNumber: 1,
    gauge: 0,
    score: 0,
    bestScore: 0,
    finished: false,
    winner: null,
    reason: null,
  })

  const [bestScore, setBestScore] = useState(() => {
    const savedScore = Number(window.localStorage.getItem(BEST_SCORE_KEY))
    return Number.isFinite(savedScore) ? savedScore : 0
  })

  const flightRef = useRef<Flight | null>(null)
  const allyPositionRef = useRef({ ...START_POSITION })
  const enemyPositionRef = useRef({ x: START_POSITION.x, y: -START_POSITION.y })
  const rallyRef = useRef(0)
  const pointPauseRemainingRef = useRef(0)
  const netHitsRef = useRef<[number, number]>([0, 0])
  const pointsRef = useRef<[number, number]>([0, 0])
  const gamesWonRef = useRef<[number, number]>([0, 0])
  const completedGamesRef = useRef(0)
  const startedRef = useRef(false)
  const cutInRef = useRef<GameCutIn | null>(null)
  const cutInRemainingRef = useRef(0)
  const pendingFinishRef = useRef<{ reason: GameOverReason; winner: PlayerId } | null>(null)
  const gaugeRef = useRef(0)
  const nearMissScoreRef = useRef(0)
  const bestScoreRef = useRef(bestScore)
  const finishedRef = useRef(false)
  const winnerRef = useRef<PlayerId | null>(null)
  const reasonRef = useRef<GameOverReason | null>(null)

  const start = useCallback(() => {
    if (startedRef.current) return
    startedRef.current = true
    setView((current) => ({ ...current, started: true }))
  }, [])

  useHeadEvent((event) => {
    if (
      event.type !== 'move' ||
      !startedRef.current ||
      pointPauseRemainingRef.current > 0 ||
      cutInRef.current !== null ||
      finishedRef.current
    ) return

    const movementPercent = Math.min(1, Math.max(0, event.ratio)) * 100
    if (movementPercent > GAUGE_THRESHOLD) {
      gaugeRef.current = Math.min(
        100,
        gaugeRef.current + movementPercent * GAUGE_GAIN_FACTOR,
      )
    }
  })

  if (flightRef.current === null) {
    const outcome = decideOutcome(0)
    flightRef.current = createFlight(
      START_POSITION,
      getTarget(0, outcome),
      outcome,
      getHitter(0),
    )
  }

  useEffect(() => {
    let frameId = 0
    let lastTime = performance.now()

    const finish = (reason: GameOverReason, winner: PlayerId) => {
      finishedRef.current = true
      winnerRef.current = winner
      reasonRef.current = reason
    }

    const awardPoint = (playerAtFault: PlayerId) => {
      const winner: PlayerId = playerAtFault === 0 ? 1 : 0
      const nextPoints: [number, number] = [pointsRef.current[0], pointsRef.current[1]]
      nextPoints[winner] += 1
      pointsRef.current = nextPoints

      if (nextPoints[winner] >= POINTS_TO_WIN) {
        const nextGamesWon: [number, number] = [gamesWonRef.current[0], gamesWonRef.current[1]]
        nextGamesWon[winner] += 1
        gamesWonRef.current = nextGamesWon
        pointsRef.current = [0, 0]
        completedGamesRef.current += 1

        cutInRef.current = {
          gamesWon: nextGamesWon,
          winner,
          gameNumber: completedGamesRef.current,
        }
        cutInRemainingRef.current = GAME_CUT_IN_DURATION

        if (
          nextGamesWon[winner] >= MATCH_GAMES_TO_WIN ||
          completedGamesRef.current >= MAX_MATCH_GAMES
        ) {
          pendingFinishRef.current = { reason: 'matchComplete', winner }
        } else {
          rallyRef.current = 0
          const outcome = decideOutcome(0)
          flightRef.current = createFlight(
            START_POSITION,
            getTarget(0, outcome),
            outcome,
            getHitter(0),
          )
        }
        return
      }

      rallyRef.current = 0
      pointPauseRemainingRef.current = POINT_PAUSE_DURATION
    }

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const coat = coatRef.current
      const flight = flightRef.current

      if (!startedRef.current) {
        frameId = requestAnimationFrame(loop)
        return
      }

      if (cutInRef.current) {
        cutInRemainingRef.current -= dt
        if (cutInRemainingRef.current > 0) {
          frameId = requestAnimationFrame(loop)
          return
        }

        cutInRef.current = null
        if (pendingFinishRef.current) {
          const pendingFinish = pendingFinishRef.current
          pendingFinishRef.current = null
          finish(pendingFinish.reason, pendingFinish.winner)
        }
      }

      const pointPaused = pointPauseRemainingRef.current > 0
      if (pointPaused) {
        pointPauseRemainingRef.current = Math.max(0, pointPauseRemainingRef.current - dt)
        if (pointPauseRemainingRef.current === 0) {
          const outcome = decideOutcome(0)
          flightRef.current = createFlight(
            START_POSITION,
            getTarget(0, outcome),
            outcome,
            getHitter(0),
          )
        }
      }

      if (coat && flight) {
        if (!finishedRef.current && !pointPaused) {
          if (gaugeRef.current >= 100) {
            finish('caught', 1)
          } else {
            if (input.getNetHeight() < LOW_NET_GAUGE_THRESHOLD) {
              gaugeRef.current = Math.min(
                100,
                gaugeRef.current + LOW_NET_GAUGE_GAIN_PER_SECOND * dt,
              )
            } else {
              gaugeRef.current = Math.max(
                0,
                gaugeRef.current - GAUGE_DECAY_PER_SECOND * dt,
              )
            }

            if (flight.dropT !== null) {
              flight.dropT += dt
              if (flight.dropZ - 0.5 * GRAVITY * flight.dropT * flight.dropT <= 0) {
                awardPoint(flight.hitter)
              }
            } else {
              flight.elapsed += dt

              const receiverPosition =
                flight.hitter === 1 ? allyPositionRef.current : enemyPositionRef.current
              const deltaX = flight.endX - receiverPosition.x
              const deltaY = flight.endY - receiverPosition.y
              const distance = Math.hypot(deltaX, deltaY)
              if (distance > 0) {
                const step = Math.min(ALLY_MOVE_SPEED * dt, distance)
                receiverPosition.x += (deltaX / distance) * step
                receiverPosition.y += (deltaY / distance) * step
              }

              if (
                flight.netT !== null &&
                !flight.netCounted &&
                flight.elapsed >= flight.netT
              ) {
                flight.netCounted = true

                const ballHeight = netHeightOf(flight.outcome)
                const netHeight = NET_HEIGHT * input.getNetHeight()
                if (ballHeight < netHeight) {
                  netHitsRef.current[flight.hitter] += 1
                  const ratio = flight.netT / flight.t1
                  const side = flight.startY < 0 ? -1 : 1
                  flight.dropX = flight.startX + (flight.bounceX - flight.startX) * ratio
                  flight.dropY = side * 0.15
                  flight.dropZ = ballHeight
                  flight.dropT = 0
                } else if (ballHeight - netHeight <= NEAR_MISS_CLEARANCE) {
                  nearMissScoreRef.current += NEAR_MISS_SCORE
                }
              }

              if (flight.dropT === null && flight.elapsed >= flight.t1 + flight.t2) {
                if (flight.outcome === 'miss') {
                  awardPoint(flight.hitter)
                } else {
                  rallyRef.current += 1
                  const nextRally = rallyRef.current
                  const outcome = decideOutcome(nextRally)
                  flightRef.current = createFlight(
                    { x: flight.endX, y: flight.endY },
                    getTarget(nextRally, outcome),
                    outcome,
                    getHitter(nextRally),
                  )
                }
              }
            }
          }
        }

        const score =
          Math.floor(gaugeRef.current * TECHNICAL_POINTS) + nearMissScoreRef.current
        if (score > bestScoreRef.current) {
          window.localStorage.setItem(BEST_SCORE_KEY, String(score))
          bestScoreRef.current = score
          setBestScore(score)
        }

        const currentFlight = flightRef.current ?? flight
        const position = positionAt(currentFlight)
        const projected = project(position, coat.clientWidth, coat.clientHeight)
        const allyProjected = project(
          { ...allyPositionRef.current, z: 0 },
          coat.clientWidth,
          coat.clientHeight,
        )
        const enemyProjected = project(
          { ...enemyPositionRef.current, z: 0 },
          coat.clientWidth,
          coat.clientHeight,
        )

        setView({
          ball: {
            x: projected.x,
            y: projected.y,
            z: position.z,
            shadowX: projected.shadowX,
            shadowY: projected.shadowY,
            scale: projected.scale,
            isFarSide: position.y > 0,
          },
          ally: {
            x: allyProjected.x,
            y: allyProjected.y,
            scale: allyProjected.scale,
          },
          enemy: {
            x: enemyProjected.x,
            y: enemyProjected.y,
            scale: enemyProjected.scale,
          },
          started: startedRef.current,
          cutIn: cutInRef.current,
          rally: rallyRef.current + 1,
          netHits: [netHitsRef.current[0], netHitsRef.current[1]],
          points: [pointsRef.current[0], pointsRef.current[1]],
          gamesWon: [gamesWonRef.current[0], gamesWonRef.current[1]],
          gameNumber: Math.min(completedGamesRef.current + 1, MAX_MATCH_GAMES),
          gauge: gaugeRef.current,
          score,
          bestScore: bestScoreRef.current,
          finished: finishedRef.current,
          winner: winnerRef.current,
          reason: reasonRef.current,
        })
      }

      if (!finishedRef.current) {
        frameId = requestAnimationFrame(loop)
      }
    }

    frameId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frameId)
  }, [coatRef, input])

  return { ...view, start }
}
