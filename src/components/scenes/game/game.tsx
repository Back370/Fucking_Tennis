import { useRef, useState } from 'react'
import './game.css'
import { useGame } from '../../../hooks/useGame'

export const Game = () => {
    const [isPauseModal, setIsPauseModal] = useState<boolean>(false)
    const coatRef = useRef<HTMLDivElement>(null)
    const { ball, rally, netHits, finished, loser, reason } = useGame(coatRef)

    return (
        <div className="coat" ref={coatRef}>
            <div
                className="shadow"
                style={{ translate: `${ball.shadowX}px ${ball.shadowY}px`, scale: ball.scale }}
            />
            <div
                className="ball"
                style={{ translate: `${ball.x}px ${ball.y}px`, scale: ball.scale }}
            />

            <div className="score">
                {rally}球目 / ネット A:{netHits[0]} B:{netHits[1]}
            </div>

            {finished && (
                <div className="result">
                    {loser === 0 ? "A" : "B"} のミス ({reason === "netFault" ? "ネット" : "アウト"})
                </div>
            )}
        </div>
    )
}
