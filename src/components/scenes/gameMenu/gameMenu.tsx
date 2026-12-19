import { Link } from "react-router-dom";
import "./gameMenu.css";
import { useState } from "react";

type GameMode = "singles" | "doubles";

export const GameMenu = () => {
    const [gameMode, setGameMode] = useState<GameMode>("singles");

    return (
        <div className="gameMenu">
            <div className="backWrapper">
                <img src="/src/assets/image/back.png" />
                <Link to="/menu" className="backHitbox"></Link>
            </div>

            <div
                className="singlesWrapper"
                onClick={() => setGameMode("singles")}
            >
                <img src="/src/assets/image/singles.png" />
                <Link to="/game" className="singlesHitbox"></Link>
            </div>

            <div
                className="doublesWrapper"
                onClick={() => setGameMode("doubles")}
            >
                <img src="/src/assets/image/doubles.png" />
                {/* <Link to="/game" className="doublesHitbox"></Link> */}
            </div>
        </div>
    );
};
