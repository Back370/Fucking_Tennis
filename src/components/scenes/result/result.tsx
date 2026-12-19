import './result.css'
import { Link, Navigate, useLocation } from 'react-router-dom'
import disqualificationText from '../../../assets/image/disqualification_text.png'
import winText from '../../../assets/image/win_text.png'
import loseText from '../../../assets/image/lose_text.png'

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
    // ゲージが 100% になったときは勝ち負けより「失格」を見せる
    const resultText =
        reason === 'caught'
            ? { src: disqualificationText, alt: '失格' }
            : winner === 'A'
                ? { src: winText, alt: 'WIN' }
                : { src: loseText, alt: 'LOSE' }

    return (
        <div className="resultScene">
            <h1 className="resultTitle">
                <img className="resultTitleImage" src={resultText.src} alt={resultText.alt} />
            </h1>
            <p className="resultScoreText">スコア: {score}</p>
            <p className="resultBestScoreText">最高スコア: {bestScore}</p>
            <div className="resultButtons">
                {/* /game に移るとゲーム画面が作り直されるので、最初から遊び直せる */}
                <Link to="/game" replace className="resultRetryBtn">
                    もう一回遊ぶ
                </Link>
                <Link to="/menu" className="resultMenuBtn">
                    メニューへ戻る
                </Link>
            </div>
        </div>
    )
}