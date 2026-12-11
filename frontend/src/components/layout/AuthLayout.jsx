import { GraduationCap } from 'lucide-react';
import './AuthLayout.css';

const AuthLayout = ({ title, subtitle, children, footer }) => (
    <main className="auth-page">
        <div className="auth-panel">
            <span className="brand">
                <span className="brand__mark"><GraduationCap size={18} aria-hidden="true" /></span>
                Sistema Académico
            </span>
            <div className="auth-card">
                <header className="auth-card__header">
                    <h1>{title}</h1>
                    {subtitle && <p className="text-secondary">{subtitle}</p>}
                </header>
                {children}
            </div>
            {footer && <p className="auth-footer">{footer}</p>}
        </div>
    </main>
);

export default AuthLayout;
