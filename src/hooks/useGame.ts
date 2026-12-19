import { useEffect, useRef, useState, type RefObject } from 'react'

type Outcome = 'normal' | 'netIn' | 'netFault' | 'miss'
type PlayerId = 0 | 1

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
}

type GameView = {
  ball: BallView
  rally: number
  netHits: [number, number]
  finished: boolean
  loser: PlayerId | null
  reason: Outcome | null
}

const GRAVITY = 9.8
const NET_HEIGHT = 0.914
const HIT_HEIGHT = 1
const FLIGHT_TIME = 1.2
const MAX_RALLY = 20
const NET_PLAYER: PlayerId = 1
const NET_IN_PROBABILITY: [number, number] = [0.05, 0.35]

const CAMERA_DISTANCE = 26.8
const HORIZON_HEIGHT = -0.093
const PERSPECTIVE_ROW = 14.6
const X_SCALE = 1.666
const Z_EXAGGERATION = 2.2
const BALL_NET_SCALE = 1.2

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
    y: groundRow - point.z * pixelsPerMeter * Z_EXAGGERATION,
    shadowX: screenX,
    shadowY: groundRow,
    scale: (BALL_NET_SCALE * CAMERA_DISTANCE) / distance,
  }
}

const decideOutcome = (rally: number): Outcome => {
  const hitter = getHitter(rally)

  if (rally === MAX_RALLY - 1) {
    return hitter === NET_PLAYER ? 'netFault' : 'miss'
  }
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
  if (outcome === 'netFault') return NET_HEIGHT - 0.25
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
  const [view, setView] = useState<GameView>({
    ball: { x: 0, y: 0, z: 0, shadowX: 0, shadowY: 0, scale: 1 },
    rally: 1,
    netHits: [0, 0],
    finished: false,
    loser: null,
    reason: null,
  })

  const flightRef = useRef<Flight | null>(null)
  const rallyRef = useRef(0)
  const netHitsRef = useRef<[number, number]>([0, 0])
  const finishedRef = useRef(false)
  const loserRef = useRef<PlayerId | null>(null)
  const reasonRef = useRef<Outcome | null>(null)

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

    const finish = (loser: PlayerId, reason: Outcome) => {
      finishedRef.current = true
      loserRef.current = loser
      reasonRef.current = reason
    }

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const coat = coatRef.current
      const flight = flightRef.current

      if (coat && flight) {
        if (!finishedRef.current) {
          if (flight.dropT !== null) {
            flight.dropT += dt
            if (flight.dropZ - 0.5 * GRAVITY * flight.dropT * flight.dropT <= 0) {
              finish(flight.hitter, 'netFault')
            }
          } else {
            flight.elapsed += dt

            if (
              flight.netT !== null &&
              !flight.netCounted &&
              flight.elapsed >= flight.netT &&
              (flight.outcome === 'netIn' || flight.outcome === 'netFault')
            ) {
              flight.netCounted = true
              netHitsRef.current[flight.hitter] += 1

              if (flight.outcome === 'netFault') {
                const ratio = flight.netT / flight.t1
                const side = flight.startY < 0 ? -1 : 1
                flight.dropX = flight.startX + (flight.bounceX - flight.startX) * ratio
                flight.dropY = side * 0.15
                flight.dropZ = netHeightOf('netFault')
                flight.dropT = 0
              }
            }

            if (flight.dropT === null && flight.elapsed >= flight.t1 + flight.t2) {
              if (flight.outcome === 'miss') {
                finish(flight.hitter, 'miss')
              } else {
                rallyRef.current += 1
                const nextRally = rallyRef.current

                if (nextRally >= MAX_RALLY) {
                  finish(flight.hitter, 'miss')
                } else {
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

        const currentFlight = flightRef.current ?? flight
        const position = positionAt(currentFlight)
        const projected = project(position, coat.clientWidth, coat.clientHeight)

        setView({
          ball: {
            x: projected.x,
            y: projected.y,
            z: position.z,
            shadowX: projected.shadowX,
            shadowY: projected.shadowY,
            scale: projected.scale,
          },
          rally: rallyRef.current + 1,
          netHits: [netHitsRef.current[0], netHitsRef.current[1]],
          finished: finishedRef.current,
          loser: loserRef.current,
          reason: reasonRef.current,
        })
      }

      if (!finishedRef.current) {
        frameId = requestAnimationFrame(loop)
      }
    }

    frameId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frameId)
  }, [coatRef])

  return { ...view }
}
