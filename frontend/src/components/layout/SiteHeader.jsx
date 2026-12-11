import { Link, NavLink } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { NOMBRE_SITIO } from '../../constants/sitio';
import './AppHeader.css';
import './Site.css';

/** Encabezado de las páginas públicas (landing, planes, modo invitado y legales). */
const SiteHeader = () => {
    const { token } = useAuth();

    return (
        <header className="app-header">
            <div className="app-header__inner">
                <Link to="/" className="brand site-header__brand">
                    <span className="brand__mark"><GraduationCap size={18} aria-hidden="true" /></span>
                    <span className="app-header__title">{NOMBRE_SITIO}</span>
                </Link>
                <nav className="site-nav" aria-label="Principal">
                    <NavLink to="/demo" className="site-nav__link site-nav__link--secundario">Probar</NavLink>
                    {token ? (
                        <Link to="/dashboard" className="btn btn--primary btn--sm">Mi panel</Link>
                    ) : (
                        <>
                            <Link to="/login" className="site-nav__link">Ingresar</Link>
                            <Link to="/register" className="btn btn--primary btn--sm">Crear cuenta</Link>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
};

export default SiteHeader;
