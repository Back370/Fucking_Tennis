import { Route, Routes } from "react-router-dom";
import "./App.css";
import { Title } from "./components/scenes/title/title";
import { Menu } from "./components/scenes/menu/menu";
import { Setting } from "./components/scenes/setting/setting";
import { useState } from "react";
import { Game } from "./components/scenes/game/game";
import { Practice } from "./components/scenes/practice/practice";
import { GameMenu } from "./components/scenes/gameMenu/gameMenu";

function App() {
    const [page, setPage] = useState<string>("");

    return (
        <div className="field">
            <Routes>
                <Route path="/" element={<Title />} />
                <Route path="/menu" element={<Menu />} />
                <Route path="/setting" element={<Setting />} />
                <Route path="/game" element={<Game />} />
                <Route path="/gameMenu" element={<GameMenu />} />
                <Route path="/practice" element={<Practice />} />
            </Routes>
        </div>
    );
}

export default App;
