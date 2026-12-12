import { LogOut } from 'lucide-react';
import MarcaEska from '../ui/MarcaEska';
import { NOMBRE_SITIO } from '../../constants/sitio';
import Button from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import './AppHeader.css';

/** Barra superior de la app. `children` son las acciones de la página, agrupadas a la derecha. */
const AppHeader = ({ children }) => {
    const { user, logout } = useAuth();

    return (
        <header className="app-header">
            <div className="app-header__inner">
                <span className="brand">
                    <MarcaEska />
                    <span className="app-header__title">{NOMBRE_SITIO}</span>
                </span>
                <div className="app-header__derecha">
                    {children && (
                        <div className="app-header__acciones" role="group" aria-label="Acciones">
                            {children}
                        </div>
                    )}
                    <div className="app-header__user">
                        {user && (
                            <span className="app-header__identity" title={user.nombre}>
                                <span className="app-header__avatar" aria-hidden="true">{iniciales(user.nombre)}</span>
                                <span className="app-header__name">{user.nombre}</span>
                            </span>
                        )}
                        <Button variant="ghost" size="sm" icon={LogOut} onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión" />
                    </div>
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
