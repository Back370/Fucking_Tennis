import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import './game.css'
import { useState } from "react";
import { useGame } from '../../../hooks/useGame'
import { useHeadInput } from '../../../recognition/useHeadInput'
import netImage from '../../../assets/image/net.png'
import type { ResultState } from '../result/result'

import {RuleButton, VolumeSetting} from '../setting/setting.tsx'
import '../setting/setting.css'

 const PauseButton = () => {
    const [isPauseModal, setIsPauseModal] = useState<boolean>(false);

    return(
        <div>


        
        <button className = "pauseButton" onClick={() => setIsPauseModal(true)}>
            | |
        </button>
        {isPauseModal && (
                <div className="modal">
                    <div className="modalContent">
                        <VolumeSetting/>
                        <h1>ポーズ</h1>
                        <button className = "closeButton" onClick={() => setIsPauseModal(false)}>
                            閉じる
                        </button>
                        <RuleButton/>
                    </div>
                </div>
            )}
            </div>
    )
}

export const Game = () => {
    const coatRef = useRef<HTMLDivElement>(null)
    const navigate = useNavigate()
    const input = useHeadInput()
    const {
        ball,
        rally,
        netHits,
        points,
        gamesWon,
        gameNumber,
        gauge,
        score,
        bestScore,
        finished,
        winner,
        reason,
    } = useGame(coatRef)

    useEffect(() => {
        if (!finished || winner === null || reason === null) return

        const result: ResultState = {
            winner: winner === 0 ? 'A' : 'B',
            score,
            bestScore,
            reason,
        }
        navigate('/result', { replace: true, state: result })
    }, [bestScore, finished, navigate, reason, score, winner])

    return (
        <div className="coat" ref={coatRef}>







            <div
                className="shadow"
                style={{ translate: `${ball.shadowX}px ${ball.shadowY}px`, scale: ball.scale }}
            />
            <img
                className="gameNet"
                src={netImage}
                alt=""
                style={{ transform: `translate(-50%, -45%) scaleY(${input.getNetHeight()})` }}
            />
            <div
                className="ball"
                style={{
                    translate: `${ball.x}px ${ball.y}px`,
                    scale: ball.scale,
                    zIndex: ball.isFarSide ? 0 : 2,
                }}
            />

            <div className="gameHud">
                第{gameNumber}ゲーム / 点数 A:{points[0]} B:{points[1]}
                <br />
                ゲーム数 A:{gamesWon[0]} B:{gamesWon[1]}
                <br />
                {rally}球目 / ネット A:{netHits[0]} B:{netHits[1]}
                <br />
                スコア: {score} / ベスト: {bestScore}
            </div>
            <div
                className="gameGauge"
                role="meter"
                aria-label="ばれそうゲージ"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(gauge)}
            >
                <div
                    className={`gameGaugeFill ${gauge >= 80 ? 'isDanger' : ''}`}
                    style={{ height: `${gauge}%` }}
                />
            </div>
            <PauseButton/>

        </div>
    )
}
