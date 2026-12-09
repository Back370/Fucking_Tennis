import { Link } from "react-router-dom"

export const Menue =()=>{
    return(
        <>
        <Link to="/practice">練習</Link>
        <Link to="/gameMenue">試合</Link>
        <Link to="/setting">設定</Link>
        </>
    )
}