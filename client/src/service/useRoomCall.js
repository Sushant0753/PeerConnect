import { useEffect, useRef, useState } from "react";
import { createPeerConnection } from "./peer";

const joiningMessage = "Joining the room…";
const waitingMessage = "Waiting for the other participant to be ready…";

export function useRoomCall(socket, roomId) {
    const [status, setStatus] = useState({ message: joiningMessage });
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [remaining, setRemaining] = useState(null);
    const retry = useRef(null);

    useEffect(() => {
        let active = true;
        let joined = false;
        let requestingMedia = false;
        let stream = null;
        let attempt = null;
        let countdownTimer;

        function closeCall() {
            clearInterval(countdownTimer);
            const previous = attempt;
            attempt = null;
            previous?.peer.close();
        }

        function resetCall() {
            closeCall();
            setRemaining(null);
            setRemoteStream(null);
        }

        function changeStatus(message, onRetry = null, screen = "waiting") {
            retry.current = onRetry;
            setStatus({ message, canRetry: Boolean(onRetry), screen });
        }

        async function requestMedia() {
            if (requestingMedia) return;
            requestingMedia = true;
            changeStatus("Allow camera and microphone access to get ready.");

            try {
                const media = await navigator.mediaDevices.getUserMedia({
                    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                    video: true,
                });

                if (!active) {
                    media.getTracks().forEach(track => track.stop());
                    return;
                }
                stream = media;
                setLocalStream(stream);
                if (joined) {
                    changeStatus(waitingMessage);
                    socket.emit("room-ready");
                }
            } catch {
                if (active) {
                    changeStatus("Camera and microphone access is needed. Check your browser permissions and try again.", requestMedia);
                }
            } finally {
                requestingMedia = false;
            }
        }

        function joinRoom() {
            const socketId = socket.id;
            changeStatus(joiningMessage);
            socket.timeout(10_000).emit("join-room", { roomId }, (error, result) => {
                if (!active || !socket.connected || socket.id !== socketId) return;

                if (error || result?.error) {
                    changeStatus(result?.error ?? "Couldn’t join the room. Try again.", joinRoom);
                    return;
                }
                joined = true;
                if (stream) {
                    changeStatus(waitingMessage);
                    socket.emit("room-ready");
                } else if (requestingMedia) {
                    changeStatus("Allow camera and microphone access to get ready.");
                } else {
                    void requestMedia();
                }
            });
        }

        function handleDisconnect() {
            joined = false;
            resetCall();
            changeStatus("Reconnecting to the room…", null, "disconnected");
        }

        function handleWaiting({ participantLeft }) {
            resetCall();
            if (stream) {
                if (participantLeft) {
                    changeStatus("The other participant left. Waiting for someone to join…", null, "disconnected");
                } else {
                    changeStatus(waitingMessage);
                }
            }
        }

        function handleCountdown({ durationMs }) {
            resetCall();
            changeStatus("");
            const endsAt = performance.now() + durationMs;
            const tick = () => setRemaining(Math.max(1, Math.ceil((endsAt - performance.now()) / 1000)));
            tick();
            countdownTimer = setInterval(tick, 250);
        }

        function sendSignal(call, signal) {
            if (attempt === call && socket.connected) {
                socket.emit("call-signal", { attemptId: call.id, ...signal });
            }
        }

        function reportFailure(call) {
            if (attempt === call && socket.connected) socket.emit("call-failed", call.id);
        }

        async function handleStart({ attemptId, initiatorId }) {
            resetCall();
            if (!joined || !stream) return;
            changeStatus("Connecting…");

            try {
                const peer = createPeerConnection(stream);
                const call = { id: attemptId, peer, pendingIce: [], signaling: Promise.resolve() };
                attempt = call;

                peer.onicecandidate = ({ candidate }) => {
                    if (candidate) sendSignal(call, { candidate: candidate.toJSON() });
                };
                peer.ontrack = ({ streams }) => {
                    if (attempt === call) setRemoteStream(streams[0]);
                };
                peer.onconnectionstatechange = () => {
                    if (attempt !== call) return;
                    if (peer.connectionState === "connected") {
                        changeStatus("", null, "active");
                        socket.emit("call-connected", call.id);
                    } else if (peer.connectionState === "failed") {
                        reportFailure(call);
                    }
                };

                if (socket.id === initiatorId) {
                    await peer.setLocalDescription(await peer.createOffer());
                    sendSignal(call, { description: peer.localDescription.toJSON() });
                }
            } catch {
                if (active && joined && socket.connected) {
                    socket.emit("call-failed", attemptId);
                }
            }
        }

        function handleSignal({ attemptId, description, candidate }) {
            const call = attempt;
            if (call?.id !== attemptId) return;

            // Preserve the server's signaling order while browser operations are pending.
            const { peer } = call;
            call.signaling = call.signaling.then(async () => {
                if (attempt !== call) return;
                if (description) {
                    await peer.setRemoteDescription(description);
                    for (const pending of call.pendingIce.splice(0)) {
                        await peer.addIceCandidate(pending);
                    }
                    if (description.type === "offer") {
                        await peer.setLocalDescription(await peer.createAnswer());
                        sendSignal(call, { description: peer.localDescription.toJSON() });
                    }
                } else if (candidate) {
                    if (peer.remoteDescription) await peer.addIceCandidate(candidate);
                    else call.pendingIce.push(candidate);
                }
            }).catch(() => reportFailure(call));
        }

        function handleFailure({ message }) {
            resetCall();
            changeStatus(message, () => socket.emit("call-retry"), "disconnected");
        }

        const handlers = {
            connect: joinRoom,
            disconnect: handleDisconnect,
            "call-waiting": handleWaiting,
            "call-countdown": handleCountdown,
            "call-start": handleStart,
            "call-signal": handleSignal,
            "call-failed": handleFailure,
        };
        setLocalStream(null);
        resetCall();
        changeStatus(joiningMessage);
        for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler);
        if (socket.connected) joinRoom();

        return () => {
            active = false;
            if (socket.connected) socket.emit("leave-room");
            for (const [event, handler] of Object.entries(handlers)) socket.off(event, handler);
            closeCall();
            stream?.getTracks().forEach(track => track.stop());
        };
    }, [socket, roomId]);

    return { status, remaining, localStream, remoteStream, retry: () => retry.current?.() };
}
