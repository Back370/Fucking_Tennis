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
        <div>
            <Link to="/menue">戻る</Link>
            <VolumeSetting />
            
            <button className = "ruleButton" onClick={() => setIsRuleModal(true)}>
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
                        <p></p>
                        <p></p>
                        <p></p>
                        <p></p>
                        <p></p>
                        <p></p>
                        <p></p>


                        <button className = "closeButton" onClick={() => setIsRuleModal(false)}>
                            閉じる
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};