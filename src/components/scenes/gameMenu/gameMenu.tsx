import { Link } from "react-router-dom";
import "./gameMenu.css";
import { useState } from "react";

type GameMode = "singles" | "doubles";

export const GameMenu = () => {
    const [gameMode, setGameMode] = useState<GameMode>("singles");

    return (
        <>
            <Link to="/menu">戻る</Link>

            <div
                className={`gameModeBtn ${gameMode == "singles" && "activeBtn"}`}
                onClick={() => setGameMode("singles")}
            >
                シングルス
            </div>

            <div
                className={`gameModeBtn ${gameMode == "doubles" && "activeBtn"}`}
                onClick={() => setGameMode("doubles")}
            >
                ダブルス
            </div>

            <Link to="/game">ゲームスタート</Link>
        </>
    );
};
