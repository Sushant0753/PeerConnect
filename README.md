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

```mermaid
flowchart TB
    subgraph Signaling["Signaling service"]
        Server["Node.js · Express · Socket.IO<br/>In-memory rooms and socket IDs"]
    end

    subgraph Call["Two browser clients"]
        direction LR
        A["Participant A<br/>React lobby and call UI<br/>WebRTC peer connection"]
        B["Participant B<br/>React lobby and call UI<br/>WebRTC peer connection"]
        A <-->|"WebRTC audio and video"| B
    end

    Server <-->|"Socket.IO signaling"| A
    Server <-->|"Socket.IO signaling"| B
    A -.-> STUN["Google and Twilio STUN<br/>ICE address discovery"]
    B -.-> STUN

    classDef server fill:#eaf4ff,stroke:#1673bd,color:#14283e
    classDef browser fill:#f3eeff,stroke:#7754b8,color:#2d2044
    classDef network fill:#eaf8f3,stroke:#2d8c72,color:#143b33
    class Server server
    class A,B browser
    class STUN network
```

Each browser submits a room code over Socket.IO. The server groups sockets by room and relays WebRTC offers, answers, and renegotiation messages. The browsers use the configured STUN servers for ICE address discovery and exchange audio and video peer to peer.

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
4. Once both users are in the room, click the "Call" button to initiate the video call
5. Use the control buttons to:
   - Toggle microphone
   - Toggle video
   - End call

## Deployment

The application is configured for deployment on:
- Frontend: Vercel
- Backend: Any Node.js hosting service (Render)

Make sure to update the `VITE_SOCKET_SERVER_URL` in your frontend environment variables to point to your deployed backend URL.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.
