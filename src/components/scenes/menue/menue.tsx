import { Link } from "react-router-dom";
import "./menue.css";

export const Menue = () => {
    return (
        <div className="menue">
            <div className="practiceWrapper">
                <img src="/src/assets/image/practice.png" alt="練習" />

                <Link
                    to="/practice"
                    className="practiceHitbox"
                    aria-label="練習"
                />
            </div>
            <Link to="/gameMenue" className="gameMenue">
                試合
            </Link>
            <Link to="/setting" className="setting">
                設定
            </Link>
        </div>
    );
};
