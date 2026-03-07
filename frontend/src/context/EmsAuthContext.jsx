import { createContext, useContext, useEffect, useState } from 'react';
import { emsApi } from '../api';

const EmsAuthContext = createContext(null);

export const EmsAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    emsApi.get('/auth/me')
      .then(res => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const register = async (data) => {
    const res = await emsApi.post('/auth/register', data);
    setUser(res.data.user);
    return res.data;
  };

  const login = async (data) => {
    const res = await emsApi.post('/auth/login', data);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    await emsApi.post('/auth/logout');
    setUser(null);
  };

  return (
    <EmsAuthContext.Provider value={{ user, loading, register, login, logout, setUser }}>
      {children}
    </EmsAuthContext.Provider>
  );
};

export const useEmsAuth = () => useContext(EmsAuthContext);
