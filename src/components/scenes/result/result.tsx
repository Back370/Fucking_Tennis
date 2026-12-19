import './result.css'
import { Link, Navigate, useLocation } from 'react-router-dom'

export type ResultState = {
    winner: 'A' | 'B'
    score: number
    bestScore: number
    reason: 'caught' | 'matchComplete'
}

const isResultState = (state: unknown): state is ResultState => {
    if (typeof state !== 'object' || state === null) return false

    const result = state as Record<string, unknown>
    return (
        (result.winner === 'A' || result.winner === 'B') &&
        typeof result.score === 'number' &&
        Number.isFinite(result.score) &&
        typeof result.bestScore === 'number' &&
        Number.isFinite(result.bestScore) &&
        (result.reason === 'caught' || result.reason === 'matchComplete')
    )
}

export const Result = () => {
    const location = useLocation()
    if (!isResultState(location.state)) return <Navigate to="/menu" replace />

    const { winner, score, bestScore, reason } = location.state
    return (
        <div className="resultScene">
            <h1 className="resultTitleText">
                {reason === 'caught' ? '失格' : '試合結果'}
            </h1>
            <p className="resultWinnerText">
                {winner === 'A' ? 'WIN' : 'LOSE'}
            </p>
            <p className="resultScoreText">スコア: {score}</p>
            <p className="resultBestScoreText">最高スコア: {bestScore}</p>
            <Link to="/menu" className="resultMenuBtn">
                メニューへ戻る
            </Link>
        </div>
    )
}