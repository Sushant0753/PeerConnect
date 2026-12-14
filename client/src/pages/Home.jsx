import { useEffect, useState } from "react";
import { ArrowRight, Moon, Sun, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../providers/Sockets";

const themeKey = "peerconnect-theme";
const darkModeQuery = "(prefers-color-scheme: dark)";

export default function Homepage() {
    const { socket } = useSocket();
    const navigate = useNavigate();
    const [roomId, setRoomId] = useState("");
    const [themeOverride, setThemeOverride] = useState(() => {
        const savedTheme = localStorage.getItem(themeKey);
        return savedTheme === "light" || savedTheme === "dark" ? savedTheme : undefined;
    });
    const [systemIsDark, setSystemIsDark] = useState(() => window.matchMedia(darkModeQuery).matches);
    const theme = themeOverride ?? (systemIsDark ? "dark" : "light");

    useEffect(() => {
        const media = window.matchMedia(darkModeQuery);
        const updateTheme = () => setSystemIsDark(media.matches);
        media.addEventListener("change", updateTheme);
        return () => media.removeEventListener("change", updateTheme);
    }, []);

    useEffect(() => {
        function handleRoomJoined({ roomId, peerId }) {
            navigate(`/room/${encodeURIComponent(roomId)}`, {
                state: { peerId, joinedSocketId: socket.id },
            });
        }

        socket.on("join-room", handleRoomJoined);
        return () => socket.off("join-room", handleRoomJoined);
    }, [navigate, socket]);

    function toggleTheme() {
        const nextTheme = theme === "dark" ? "light" : "dark";
        localStorage.setItem(themeKey, nextTheme);
        setThemeOverride(nextTheme);
    }

    function handleSubmit(event) {
        event.preventDefault();
        const code = roomId.trim();
        if (code) socket.emit("join-room", { roomId: code });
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
                <p id="room-help">Use a shared code or make one up and send it to the person you’re calling.</p>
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
