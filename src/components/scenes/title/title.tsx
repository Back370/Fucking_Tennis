import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import "./title.css";
import { useState } from "react";

export const Title = () => {
    const [isAnimating, setIsanimating] = useState(false);
    const navigate = useNavigate();
    const handleClick = () => {
        if (isAnimating) return;
        setIsanimating(true);
    };
    return (
        <>
            <div className="camera">
                <div
                    className={`scene ${isAnimating ? "animate" : ""}`}
                    onAnimationEnd={() => navigate("/menue")}
                >
                    <Link
                        to="/menue"
                        className="link"
                        onClick={(event) => {
                            event.preventDefault();
                            handleClick();
                        }}
                    ></Link>
                    <div className="titleLogo">
                        <img src="/src/assets/image/title.png" />
                    </div>
                    <div className="net">
                        <img src="/src/assets/image/net-title.png" />
                    </div>
                    <div className="practice">
                        <img src="/src/assets/image/practice.png" />
                    </div>
                    <div className="option">
                        <img src="/src/assets/image/option.png" />
                    </div>
                    <div className="game">
                        <img src="/src/assets/image/teniss.png" />
                    </div>
                </div>
            </div>
        </>
    );
};
