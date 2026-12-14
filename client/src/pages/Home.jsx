import { useState } from "react";
import { ArrowRight, Moon, Sun, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../service/useTheme";

export default function Homepage() {
    const navigate = useNavigate();
    const [roomId, setRoomId] = useState("");
    const { theme, toggleTheme } = useTheme();

    function handleSubmit(event) {
        event.preventDefault();
        const code = roomId.trim();
        if (code) navigate(`/room/${encodeURIComponent(code)}`);
    }

    return (
        <main className="lobby" data-theme={theme}>
            <header className="lobby-header">
                <span className="lobby-brand">
                    <span className="lobby-brand-icon"><Video size={20} aria-hidden="true" /></span>
                    PeerConnect
                </span>
                <button type="button" className="lobby-theme" onClick={toggleTheme}>
                    {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                    <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                </button>
            </header>

            <section className="lobby-card" aria-labelledby="join-title">
                <h1 id="join-title">Join a room</h1>
                <p id="room-help">Share a room code with the person you’re calling. The call starts automatically once you’re both ready.</p>
                <form className="lobby-form" onSubmit={handleSubmit}>
                    <label htmlFor="room-code">Room code</label>
                    <input
                        id="room-code"
                        value={roomId}
                        onChange={event => setRoomId(event.target.value)}
                        placeholder="Enter room code"
                        aria-describedby="room-help"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                    />
                    <button type="submit">
                        Join room <ArrowRight size={18} aria-hidden="true" />
                    </button>
                </form>
            </section>
        </main>
    );
}
