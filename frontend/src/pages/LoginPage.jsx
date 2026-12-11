import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/apiError';

const LoginPage = () => {
    const { token, login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (token) return <Navigate to="/dashboard" replace />;

    const sesionExpirada = searchParams.get('sesion') === 'expirada';
    const desdeInvitado = searchParams.get('origen') === 'invitado';
    const actualizar = (campo) => (e) => setFormData({ ...formData, [campo]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(formData.email.trim(), formData.password);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo iniciar sesión.'));
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Iniciar sesión"
            subtitle="Seguí tu avance, correlativas y promedios."
            footer={<>¿No tenés cuenta? <Link to={desdeInvitado ? '/register?origen=invitado' : '/register'}>Registrate</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit}>
                {sesionExpirada && !error && (
                    <Banner tone="info">Tu sesión venció. Volvé a ingresar para continuar.</Banner>
                )}
                {desdeInvitado && !error && (
                    <Banner tone="info">Al ingresar guardamos en tu cuenta el progreso que cargaste como invitado.</Banner>
                )}
                {error && <Banner tone="error">{error}</Banner>}
                <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={actualizar('email')}
                    required
                />
                <Input
                    label="Contraseña"
                    type="password"
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={actualizar('password')}
                    required
                />
                <Button type="submit" icon={LogIn} loading={loading} fullWidth>
                    {loading ? 'Ingresando…' : 'Ingresar'}
                </Button>
            </form>
        </AuthLayout>
    );
};

export default LoginPage;
