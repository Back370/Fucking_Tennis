import { Link } from 'react-router-dom';
import './setting.css';
import { useContext, useState } from "react";
import { SettingsContext } from "./settingContext";

function VolumeSetting() {
    const { volume, setVolume } = useContext(SettingsContext);

    return (
        <div>
            <p className="volumeText">音量：{volume}%</p>

            <input
                className="volumeSlider"
                type="range"
                min="0"
                max="100"
                step="1"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
            />
        </div>
    );
}

export const Setting = () => {
    const [isRuleModal, setIsRuleModal] = useState<boolean>(false);

    return (
        <>
            <Link to="/menue">戻る</Link>
            <VolumeSetting />
        </>
    );
};