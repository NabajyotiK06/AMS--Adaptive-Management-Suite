import { createContext, useContext, useEffect, useState } from 'react';
import { hmsApi } from '../api';

const HmsAuthContext = createContext(null);

export const HmsAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hmsApi.get('/auth/me')
      .then(res => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const register = async (data) => {
    const res = await hmsApi.post('/auth/register', data);
    setUser(res.data.user);
    return res.data;
  };

  const login = async (data) => {
    const res = await hmsApi.post('/auth/login', data);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    await hmsApi.post('/auth/logout');
    setUser(null);
  };

  return (
    <HmsAuthContext.Provider value={{ user, loading, register, login, logout, setUser }}>
      {children}
    </HmsAuthContext.Provider>
  );
};

export const useHmsAuth = () => useContext(HmsAuthContext);
