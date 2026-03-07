import { Navigate } from 'react-router-dom';
import { useHmsAuth } from '../../context/HmsAuthContext';

const HmsPrivateRoute = ({ children }) => {
  const { user, loading } = useHmsAuth();
  if (loading) return <div className="loading-center"><div className="spinner hms"></div></div>;
  return user ? children : <Navigate to="/hms/login" replace />;
};
export default HmsPrivateRoute;
