import { Link } from 'react-router-dom';
import MarcaEska from '../ui/MarcaEska';
import { NOMBRE_SITIO } from '../../constants/sitio';
import { usePageMeta } from '../../hooks/usePageMeta';
import './AuthLayout.css';

const AuthLayout = ({ title, children, footer }) => {
    usePageMeta(title);

    return (
        <main className="auth-page">
            <div className="auth-panel">
                <Link to="/" className="brand site-header__brand">
                    <MarcaEska />
                    {NOMBRE_SITIO}
                </Link>
                <div className="auth-card">
                    <h1 className="visually-hidden">{title}</h1>
                    {children}
                </div>
                {footer && <p className="auth-footer">{footer}</p>}
            </div>
        </main>
    );
};

export default AuthLayout;
