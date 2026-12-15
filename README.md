# PeerConnect - WebRTC Video Calling Application

A real-time peer-to-peer video calling application built with React, Node.js, Socket.IO, and WebRTC.

## Features

- Real-time video calling
- Audio mute/unmute functionality
- Video toggle functionality
- Room-based communication
- Room-code entry with light and dark lobby themes
- Peer-to-peer connection using WebRTC
- Responsive design with Tailwind CSS

## Tech Stack

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Real-time Communication**: Socket.IO
- **Video Calling**: WebRTC
- **Styling**: Tailwind CSS
- **Routing**: React Router

## Architecture

![PeerConnect architecture showing two browsers, the Socket.IO signaling service, STUN discovery, and direct WebRTC audio and video](images/architecture.svg)

Each browser submits a room code over Socket.IO. The server coordinates the countdown and relays WebRTC offers, answers, and ICE candidates. The browsers use the configured STUN servers for ICE address discovery and exchange audio and video peer to peer.

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Modern web browser with WebRTC support

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/peer-connect.git
cd peer-connect
```

2. Install dependencies for both frontend and backend:
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

3. Create `.env` files:

Backend (.env):
```env
PORT=8000
```

Frontend (.env):
```env
VITE_SOCKET_SERVER_URL=http://localhost:8000
```

## Running the Application

1. Start the backend server:
```bash
cd server
npm start
```

2. Start the frontend development server:
```bash
cd client
npm run dev
```

3. Access the application at `http://localhost:5173`

## Usage

1. Open the application in your browser
2. Enter a room code or make one up, then click **Join room**
3. Share the same code with the other participant
4. Allow camera and microphone access. A three-second countdown begins when both participants are ready, then audio and video connect automatically.
5. Use the microphone and camera controls during the call, or click **Leave room** to end it. If connecting takes more than 30 seconds, either participant can click **Retry**.

## Deployment

The application is configured for deployment on:
- Frontend: Vercel
- Backend: Any Node.js hosting service (Render)

Make sure to update the `VITE_SOCKET_SERVER_URL` in your frontend environment variables to point to your deployed backend URL.

### Render health checks

The deployed frontend requests `GET /health` on the backend configured in `VITE_SOCKET_SERVER_URL` when PeerConnect opens and every five minutes while it stays open.

Render Free services can spin down after 15 minutes without inbound traffic, so the first visit after everyone closes PeerConnect can still have a cold start. [Render Free services](https://render.com/docs/free#spinning-down-on-idle)

### Calls across different networks

PeerConnect uses public Google and Twilio STUN servers for direct calls. Calls can time out if the participants' networks block direct WebRTC traffic.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the [MIT License](LICENSE).
