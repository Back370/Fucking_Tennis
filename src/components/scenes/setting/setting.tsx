import { Link, useLocation } from 'react-router-dom';
import './setting.css';
import { useContext, useState } from "react";
import { SettingsContext } from "./settingContext";

function Back() {
    return(
    <div className="gameMenu">
            <div className="backWrapper">
                <img src="/src/assets/image/back.png" />
                <Link to="/menu" className="backHitbox"></Link>
            </div>
        </div>
    )
}


export function VolumeSetting() {
    const location = useLocation();
    const { volume, setVolume } = useContext(SettingsContext);

    return (
        <div className={
            location.pathname === "/game"
                ? "gameVolume"
                : "settingVolume"
        }>
            
            <p className={
            location.pathname === "/game"
                ? "gameVolumeText"
                : "volumeText"
            }>音量：{volume}%</p>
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

export const RuleButton = () => {
    const [isRuleModal, setIsRuleModal] = useState<boolean>(false);

    return(
        <div>
        <button 
        className = {
            location.pathname === "/game"
                ? "gameCloseButton"
                : "closeButton"
        }
        onClick={() => setIsRuleModal(true)}>
                ルール
            </button>
        {isRuleModal && (
                <div className="modal">
                    <div className="modalContent">
                        <h1>ルール説明</h1>
                        <h3>あなたはテニスのネットです。頭を上下に動かしてネットを下げ、主催者の玉を通しましょう。</h3>
                        <p>・主催者の球がネットを超えるたびに加点されます。</p>
                        <p>・主催者の玉がネットに当たる、あるいは
                        「ばれそうゲージ」が100％になるとゲームオーバーです。</p>
                        <p> ・ばれそうゲージは大きくネットを動かすとたまり、動かずにじっとしていると減少していきます。
                            しかし、ネットが30％以上下がった状態だと、動かなくてもゲージが上がり続けます。</p>
                        <p>・1ゲーム4点、1試合で2ゲーム、最大3試合です。ゲームオーバーにならなければ次の試合に進めます。</p>
                        <p>・勝ち進むと球種が増え、球が速くなります。</p>
                        <button 
                        className = "closeButton" onClick={() => setIsRuleModal(false)}>
                            閉じる
                        </button>
                    </div>
                </div>
            )}
            </div>
    )
}
export const Setting = () => {
    

    return (
        <div>
            <VolumeSetting />
            <RuleButton />
            <Back/>
            
            

            
        </div>
    );
};