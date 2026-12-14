import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useSocket } from "../providers/Sockets";
import { useRoomCall } from "../service/useRoomCall";
import { useTheme } from "../service/useTheme";

const controlClass = "rounded-full bg-gray-700 p-3 hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-50";
const actionClass = "rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500";

export default function RoomPage() {
    const { roomId } = useParams();
    const { socket } = useSocket();
    const { theme } = useTheme();
    const { status, remaining, localStream, remoteStream, retry } = useRoomCall(socket, roomId);
    const localVideo = useRef(null);
    const remoteVideo = useRef(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoHidden, setIsVideoHidden] = useState(false);
    const [blockedStream, setBlockedStream] = useState(null);
    const showRemote = status.screen === "active" && Boolean(remoteStream);

    useEffect(() => {
        const video = localVideo.current;
        video.srcObject = localStream;
        setIsMuted(false);
        setIsVideoHidden(false);
        return () => { video.srcObject = null; };
    }, [localStream]);

    useEffect(() => {
        const video = remoteVideo.current;
        let active = true;
        video.srcObject = remoteStream;
        if (remoteStream) {
            video.play().catch(() => {
                if (active) setBlockedStream(remoteStream);
            });
        }
        return () => {
            active = false;
            video.srcObject = null;
        };
    }, [remoteStream]);

    function toggleMicrophone() {
        const muted = !isMuted;
        localStream.getAudioTracks().forEach(track => { track.enabled = !muted; });
        setIsMuted(muted);
    }

    function toggleCamera() {
        const hidden = !isVideoHidden;
        localStream.getVideoTracks().forEach(track => { track.enabled = !hidden; });
        setIsVideoHidden(hidden);
    }

    async function playRemote() {
        const video = remoteVideo.current;
        const stream = video.srcObject;
        try {
            await video.play();
            if (video.srcObject === stream) setBlockedStream(null);
        } catch {
            if (video.srcObject === stream) setBlockedStream(stream);
        }
    }

    return (
        <main
            className="room-screen flex min-h-svh flex-col text-white"
            data-theme={theme}
            data-room-state={showRemote ? "active" : status.screen === "disconnected" ? "disconnected" : "waiting"}
        >
            <div className="relative flex flex-1 items-end justify-center">
                <video
                    ref={remoteVideo}
                    className="absolute inset-0 h-full w-full bg-gray-900 object-contain"
                    autoPlay
                    playsInline
                    aria-label="Remote participant"
                    hidden={!showRemote}
                />
                <div className="relative z-10 mb-4 grid justify-items-center gap-3 px-5 text-center">
                    <p className="rounded-lg bg-gray-900/80 px-4 py-2 text-lg empty:hidden" role="status">
                        {remaining === null ? status.message : `Starting in ${remaining}…`}
                    </p>
                    {status.canRetry && (
                        <button type="button" className={actionClass} onClick={retry}>Retry</button>
                    )}
                    {showRemote && blockedStream === remoteStream && (
                        <button type="button" className={actionClass} onClick={playRemote}>Play audio</button>
                    )}
                </div>
                <video
                    ref={localVideo}
                    className="absolute bottom-4 right-4 w-32 -scale-x-100 rounded-lg bg-black shadow-lg sm:w-48"
                    autoPlay
                    playsInline
                    muted
                    aria-label="Your camera preview"
                    hidden={!localStream || !showRemote || isVideoHidden}
                />
            </div>
            <div className="flex items-center justify-center gap-4 bg-black/50 p-4">
                <button
                    type="button"
                    className={controlClass}
                    aria-label={isVideoHidden ? "Turn camera on" : "Turn camera off"}
                    onClick={toggleCamera}
                    disabled={!localStream}
                >
                    {isVideoHidden ? <VideoOff aria-hidden="true" /> : <Video aria-hidden="true" />}
                </button>
                <button
                    type="button"
                    className={controlClass}
                    aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                    onClick={toggleMicrophone}
                    disabled={!localStream}
                >
                    {isMuted ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                </button>
                <Link to="/" className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-3 hover:bg-red-500">
                    <PhoneOff size={20} aria-hidden="true" /> Leave room
                </Link>
            </div>
        </main>
    );
}
