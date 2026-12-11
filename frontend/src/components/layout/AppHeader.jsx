import { GraduationCap, LogOut } from 'lucide-react';
import Button from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import './AppHeader.css';

const AppHeader = () => {
    const { user, logout } = useAuth();

    return (
        <header className="app-header">
            <div className="app-header__inner">
                <span className="brand">
                    <span className="brand__mark"><GraduationCap size={18} aria-hidden="true" /></span>
                    <span className="app-header__title">Sistema Académico</span>
                </span>
                <div className="app-header__user">
                    {user && (
                        <span className="app-header__identity">
                            <span className="app-header__avatar" aria-hidden="true">{iniciales(user.nombre)}</span>
                            <span className="app-header__name">{user.nombre}</span>
                        </span>
                    )}
                    <Button variant="ghost" size="sm" icon={LogOut} onClick={logout} aria-label="Cerrar sesión">
                        <span className="app-header__logout-label">Cerrar sesión</span>
                    </Button>
                </div>
            </div>
        </header>
    );
};

function iniciales(nombre) {
    return nombre
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => parte[0].toUpperCase())
        .join('');
}

export default AppHeader;
