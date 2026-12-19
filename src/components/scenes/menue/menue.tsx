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
            <div className="settingWrapper">
                <img src="/src/assets/image/option.png" alt="設定" />
                <Link to="/setting" className="settingHitbox"></Link>
            </div>
            <div className="gameMenueWrapper">
                <img src="/src/assets/image/teniss.png" alt="試合" />
                <Link
                    to="/gameMenue"
                    className="gameMenueHitbox"
                    aria-label="試合"
                />
            </div>
        </div>
    );
};
