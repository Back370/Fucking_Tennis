import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './practice.css'
import allyImage from '../../../assets/image/ally_front.png'
import netImage from '../../../assets/image/net.png'
import { useHeadInput } from '../../../recognition/useHeadInput'

type PracticeStage = 'rules' | 'prompt' | 'practice'

const RULES_DIALOGUE = [
    '今回君にやってもらいたいのは、八百長試合だ。',
    '今度テニスの強者を集めたリーグ戦を主催することになったんだが、実は私はテニスが下手でね……。すぐにネットしてしまうんだ。',
    'だから君はネットを下げて、私の球がネットに当たらないようにしてくれ！',
    'ちなみに動きすぎると怪しまれてしまうから、必要最低限だけ動いてくれ。',
].join('\n\n')

export const Practice = () => {
    const [stage, setStage] = useState<PracticeStage>('rules')
    const [netHeight, setNetHeight] = useState(0.5)
    const input = useHeadInput()

    const advance = () => {
        setStage((currentStage) => {
            if (currentStage === 'rules') return 'prompt'
            if (currentStage === 'prompt') return 'practice'
            return currentStage
        })
    }

    const isPracticing = stage === 'practice'

    useEffect(() => {
        if (!isPracticing) return

        let animationFrameId = 0
        const updateNetHeight = () => {
            setNetHeight(input.getNetHeight())
            animationFrameId = requestAnimationFrame(updateNetHeight)
        }

        updateNetHeight()
        return () => cancelAnimationFrame(animationFrameId)
    }, [input, isPracticing])

    return (
        <div className="practiceScene">
            <Link to="/menu" className="practiceBackBtn">
                メニューへ戻る
            </Link>

            <img
                className="practiceNet"
                src={netImage}
                alt=""
                style={{
                    transform: `translate(-50%, -45%) scaleY(${isPracticing ? netHeight : 0.5})`,
                }}
            />

            {!isPracticing ? (
                <>
                    <img className="practiceAllyImg" src={allyImage} alt="主催者" />
                    <div className="practiceDialogue">
                        <p className="practiceDialogueText">
                            {stage === 'rules' ? RULES_DIALOGUE : '実際に動いてみてくれないか？'}
                        </p>
                        <div className="practiceDialogueControls">
                            <button className="practiceNextBtn" onClick={advance}>
                                {stage === 'rules' ? '次へ' : '練習開始'}
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="practiceInstruction">
                    頭を上下に動かしてネットを操作
                    <span>↑↓キーでも動かせます</span>
                </div>
            )}
        </div>
    )
}
