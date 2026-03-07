import { Navigate } from 'react-router-dom';
import { useEmsAuth } from '../../context/EmsAuthContext';

const EmsPrivateRoute = ({ children }) => {
  const { user, loading } = useEmsAuth();
  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;
  return user ? children : <Navigate to="/ems/login" replace />;
};
export default EmsPrivateRoute;
