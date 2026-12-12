import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import Banner from '../ui/Banner';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/apiError';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/** Divisor "o" + botón oficial de Google. No se muestra si falta el client ID. */
const BotonGoogle = () => {
    const { loginConGoogle } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    if (!CLIENT_ID) return null;

    const ingresar = async ({ credential }) => {
        setError('');
        try {
            await loginConGoogle(credential);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo ingresar con Google.'));
        }
    };

    return (
        <>
            <div className="auth-divisor" role="separator"><span>o</span></div>
            {error && <Banner tone="error">{error}</Banner>}
            <div className="auth-google">
                <GoogleLogin
                    onSuccess={ingresar}
                    onError={() => setError('No se pudo ingresar con Google.')}
                    text="continue_with"
                    shape="rectangular"
                    theme="outline"
                    size="large"
                    locale="es"
                    width="336"
                />
            </div>
        </>
    );
};

export default BotonGoogle;
