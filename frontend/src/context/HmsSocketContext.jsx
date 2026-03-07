import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useHmsAuth } from './HmsAuthContext';

const HmsSocketContext = createContext();

export const useHmsSocket = () => useContext(HmsSocketContext);

export const HmsSocketProvider = ({ children }) => {
  const { user } = useHmsAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Only connect if we have an authenticated user with an ownerId
    if (!user) return;

    let ownerId = user.ownerId || user._id;

    const newSocket = io('http://localhost:5000', {
      withCredentials: true,
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('🔗 HMS Socket connected:', newSocket.id);
      newSocket.emit('join_hms', ownerId);
    });

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user]);

  return (
    <HmsSocketContext.Provider value={socket}>
      {children}
    </HmsSocketContext.Provider>
  );
};
