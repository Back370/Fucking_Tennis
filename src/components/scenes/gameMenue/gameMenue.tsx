import { Link } from 'react-router-dom'
import './gameMenue.css'
import { useState } from 'react'

type GameMode = "singles" | "doubles"

export const GameMenue =()=>{
    const [gameMode,setGameMode]=useState<GameMode>("singles");
    
    return(
        <>
        <Link to="/menue">戻る</Link>
        
        <div className={`gameModeBtn ${gameMode=="singles"&&"activeBtn"}`}
         onClick={()=> setGameMode("singles")}>シングルス</div>

        <div className={`gameModeBtn ${gameMode=="doubles"&&"activeBtn"}`}
         onClick={()=> setGameMode("doubles")}>ダブルス</div>

        <Link to="/game">ゲームスタート</Link>
        </>
    )
}