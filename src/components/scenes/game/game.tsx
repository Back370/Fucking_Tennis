import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import './game.css'
import { useState } from "react";
import { useGame } from '../../../hooks/useGame'
import { useHeadInput } from '../../../recognition/useHeadInput'
import netImage from '../../../assets/image/net.png'
import allyBackImage from '../../../assets/image/ally_back.png'
import enemyImage from '../../../assets/image/enemy3.png'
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
        ally,
        enemy,
        started,
        start,
        cutIn,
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

    useEffect(() => {
        if (started) return

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.code !== 'Space') return
            event.preventDefault()
            start()
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [start, started])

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
            {started && (
                <>
                    <div
                        className="gamePlayerPosition"
                        style={{ translate: `${ally.x}px ${ally.y}px` }}
                    >
                        <img
                            className="gamePlayer"
                            src={allyBackImage}
                            alt=""
                            style={{ scale: ally.scale }}
                        />
                    </div>
                    <div
                        className="gamePlayerPosition gameEnemyPosition"
                        style={{ translate: `${enemy.x}px ${enemy.y}px` }}
                    >
                        <img
                            className="gamePlayer"
                            src={enemyImage}
                            alt=""
                            style={{ scale: enemy.scale }}
                        />
                    </div>
                </>
            )}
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
            {!started && (
                <div className="gameStartOverlay">
                    <p>スペースキーを押してスタート</p>
                    <button className="gameStartButton" onClick={start}>
                        スタート
                    </button>
                </div>
            )}
            {cutIn && (
                <div className="gameCutIn" role="status" aria-live="polite">
                    <p>第{cutIn.gameNumber}ゲーム終了</p>
                    <strong className="gameCutInWinner">
                        {cutIn.winner === 0 ? 'A' : 'B'} GAME!
                    </strong>
                    <div className="gameCutInScore">
                        <span>A</span>
                        <strong>{cutIn.gamesWon[0]}</strong>
                        <span>-</span>
                        <strong>{cutIn.gamesWon[1]}</strong>
                        <span>B</span>
                    </div>
                </div>
            )}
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
