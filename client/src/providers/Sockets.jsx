import { createContext, useContext, useEffect, useMemo } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);
const healthCheckIntervalMs = 5 * 60 * 1_000;

export const useSocket = () => {
    return useContext(SocketContext);
};

export const SocketProvider = (props) => {
    // eslint-disable-next-line react/prop-types
    const { children } = props;
    const socketUrl = useMemo(() => {
        if (import.meta.env.PROD) {
            return import.meta.env.VITE_SOCKET_SERVER_URL;
        }
        return 'http://localhost:8000';
    }, []);

    const socket = useMemo(() => 
        io(socketUrl, {
            withCredentials: true,
            transports: ['websocket', 'polling'],
            autoConnect: false
        })
    , [socketUrl]);

    useEffect(() => {
        socket.connect();
        return () => socket.disconnect();
    }, [socket]);

    useEffect(() => {
        if (!import.meta.env.PROD || !socketUrl) return;

        const healthUrl = new URL("/health", socketUrl);
        const controller = new AbortController();

        function checkHealth() {
            // Socket.IO handles reconnecting if the backend is unavailable.
            void fetch(healthUrl, { cache: "no-store", signal: controller.signal }).catch(() => {});
        }

        checkHealth();
        const timer = window.setInterval(checkHealth, healthCheckIntervalMs);
        return () => {
            window.clearInterval(timer);
            controller.abort();
        };
    }, [socketUrl]);

    return (
        <SocketContext.Provider value={{ socket }}>
            {children}
        </SocketContext.Provider>
    );
};
