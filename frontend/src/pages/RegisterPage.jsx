import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import BotonGoogle from '../components/layout/BotonGoogle';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/apiError';

const CLAVE_MINIMA = 8;

const RegisterPage = () => {
    const { token, register } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ nombre: '', apellido: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (token) return <Navigate to="/dashboard" replace />;

    const actualizar = (campo) => (e) => setFormData({ ...formData, [campo]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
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
            footer={<>¿Ya tenés cuenta? <Link to="/login">Ingresá</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit}>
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
                    placeholder={`Mín. ${CLAVE_MINIMA}`}
                    value={formData.password}
                    onChange={actualizar('password')}
                    required
                />
                <Button type="submit" icon={UserPlus} loading={loading} fullWidth>
                    {loading ? 'Creando cuenta…' : 'Crear cuenta'}
                </Button>
            </form>
            <BotonGoogle />
        </AuthLayout>
    );
};

export default RegisterPage;
