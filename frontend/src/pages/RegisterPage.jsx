import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { marcarUltimoParaGuardar } from '../services/progresoInvitado';
import { getErrorMessage } from '../utils/apiError';

const CLAVE_MINIMA = 8;

const RegisterPage = () => {
    const { token, register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const desdeInvitado = searchParams.get('origen') === 'invitado';
    const [formData, setFormData] = useState({ nombre: '', apellido: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (token) return <Navigate to="/dashboard" replace />;

    const actualizar = (campo) => (e) => setFormData({ ...formData, [campo]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        // Una cuenta nueva arranca con lo que se haya probado en el modo invitado
        marcarUltimoParaGuardar();
        try {
            await register({
                nombre: formData.nombre.trim(),
                apellido: formData.apellido.trim(),
                email: formData.email.trim(),
                password: formData.password,
            });
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo crear la cuenta.'));
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Crear cuenta"
            subtitle="Importá tu plan de estudios y llevá el control de tu carrera."
            footer={<>¿Ya tenés cuenta? <Link to={desdeInvitado ? '/login?origen=invitado' : '/login'}>Iniciá sesión</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit}>
                {desdeInvitado && !error && (
                    <Banner tone="info">Tu progreso del modo invitado se guarda en la cuenta apenas la crees.</Banner>
                )}
                {error && <Banner tone="error">{error}</Banner>}
                <div className="auth-form__row">
                    <Input label="Nombre" autoComplete="given-name" value={formData.nombre} onChange={actualizar('nombre')} required />
                    <Input label="Apellido" autoComplete="family-name" value={formData.apellido} onChange={actualizar('apellido')} required />
                </div>
                <Input label="Email" type="email" autoComplete="email" value={formData.email} onChange={actualizar('email')} required />
                <Input
                    label="Contraseña"
                    type="password"
                    autoComplete="new-password"
                    minLength={CLAVE_MINIMA}
                    hint={`Mínimo ${CLAVE_MINIMA} caracteres.`}
                    value={formData.password}
                    onChange={actualizar('password')}
                    required
                />
                <Button type="submit" icon={UserPlus} loading={loading} fullWidth>
                    {loading ? 'Creando cuenta…' : 'Crear cuenta'}
                </Button>
            </form>
        </AuthLayout>
    );
};

export default RegisterPage;
