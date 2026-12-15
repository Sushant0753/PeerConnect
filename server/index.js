require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Create HTTP Server
const server = http.createServer(app);

// Socket.IO setup with error handling
const io = new Server(server, {
    cors: {
        origin: ["https://peer-connect-1otf.vercel.app", "http://localhost:5173"],
        methods: ["GET", "POST"],
        credentials: true
    },
    pingTimeout: 60000,
    connectTimeout: 60000
});

const countdownMs = 3_000;
const connectionTimeoutMs = 30_000;
const rooms = new Map();
let nextAttemptId = 0;

function failCall(room, message) {
    clearTimeout(room.timer);
    room.attempt = null;
    room.phase = "failed";
    io.to(room.key).emit("call-failed", { message });
}

function startCountdown(room) {
    if (room.phase !== "waiting" || room.ready.size !== 2) return;

    const [initiatorId] = room.ready;
    const attempt = { id: ++nextAttemptId, initiatorId, connected: new Set(), answered: false };
    const participants = io.to(room.key);
    room.attempt = attempt;
    room.phase = "countdown";
    participants.emit("call-countdown", { durationMs: countdownMs });

    room.timer = setTimeout(() => {
        room.phase = "connecting";
        participants.emit("call-start", { attemptId: attempt.id, initiatorId });
        room.timer = setTimeout(() => {
            const stage = attempt.answered ? "media connection" : "offer and answer exchange";
            console.warn(`Call attempt ${attempt.id} timed out during ${stage}.`);
            failCall(room, attempt.answered
                ? "Audio and video couldn’t connect on these networks. Try again."
                : "The browsers didn’t finish setting up the call. Try again.");
        }, connectionTimeoutMs);
    }, countdownMs);
}

io.on("connection", (socket) => {
    let room;

    function leaveRoom() {
        if (!room) return;

        const wasInCall = room.phase === "connecting" || room.phase === "connected";
        socket.leave(room.key);
        room.members.delete(socket.id);
        room.ready.delete(socket.id);
        clearTimeout(room.timer);
        room.attempt = null;
        room.phase = "waiting";
        if (room.members.size === 0) rooms.delete(room.key);
        else io.to(room.key).emit("call-waiting", { participantLeft: wasInCall });
        room = undefined;
    }

    socket.on("join-room", (data, acknowledge) => {
        if (typeof acknowledge !== "function") return;
        const roomId = typeof data?.roomId === "string" ? data.roomId.trim() : "";
        if (!roomId) return acknowledge({ error: "Enter a room code." });

        const key = `room:${roomId}`;
        if (room?.key === key) return acknowledge({});

        let destination = rooms.get(key);
        if (destination?.members.size === 2) return acknowledge({ error: "This room is full." });
        if (!destination) {
            destination = { key, members: new Set(), ready: new Set(), phase: "waiting" };
            rooms.set(key, destination);
        }

        leaveRoom();
        room = destination;
        room.members.add(socket.id);
        socket.join(key);
        acknowledge({});
    });

    socket.on("room-ready", () => {
        if (!room) return;
        room.ready.add(socket.id);
        startCountdown(room);
    });

    socket.on("call-signal", (signal) => {
        if (!room?.attempt || signal?.attemptId !== room.attempt.id || room.phase === "countdown") return;
        if (signal.description?.type === "answer" && socket.id !== room.attempt.initiatorId) {
            room.attempt.answered = true;
        }
        socket.to(room.key).emit("call-signal", signal);
    });

    socket.on("call-connected", (attemptId) => {
        if (room?.phase !== "connecting" || attemptId !== room.attempt.id) return;
        room.attempt.connected.add(socket.id);
        if (room.attempt.connected.size === 2) {
            clearTimeout(room.timer);
            room.phase = "connected";
        }
    });

    socket.on("call-failed", (attemptId) => {
        if (room?.attempt && attemptId === room.attempt.id && room.phase !== "countdown") {
            failCall(room, "The call couldn’t connect. Try again.");
        }
    });

    socket.on("call-retry", () => {
        if (room?.phase !== "failed") return;
        room.phase = "waiting";
        startCountdown(room);
    });

    socket.on("leave-room", leaveRoom);
    socket.on("disconnecting", leaveRoom);
});

// Serve an uncached response so each probe reaches the web service.
app.get(['/', '/health'], (_req, res) => {
    res.set('Cache-Control', 'no-store').json({
        status: 'healthy',
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        timestamp: new Date().toISOString()
    });
});

// Start server
const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`WebSocket server is ready for connections`);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    // Implement your preferred error reporting service here
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled Rejection:', error);
    // Implement your preferred error reporting service here
});
