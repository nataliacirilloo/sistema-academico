import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LOGIN_EXPIRED_PATH } from '../../services/api';
import { isTokenValid } from '../../services/session';

const ProtectedRoute = () => {
    const { token } = useAuth();

    if (!token) return <Navigate to="/login" replace />;
    // El token puede vencer con la pestaña en segundo plano, antes de que corra el temporizador
    if (!isTokenValid(token)) return <Navigate to={LOGIN_EXPIRED_PATH} replace />;

    return <Outlet />;
};

export default ProtectedRoute;
