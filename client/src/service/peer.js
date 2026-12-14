export function createPeerConnection(stream) {
    const peer = new RTCPeerConnection({
        iceServers: [
            {
                urls: [
                    "stun:stun.l.google.com:19302",
                    "stun:global.stun.twilio.com:3478",
                ],
            },
        ],
    });

    for (const track of stream.getTracks()) {
        peer.addTrack(track, stream);
    }
    return peer;
}
