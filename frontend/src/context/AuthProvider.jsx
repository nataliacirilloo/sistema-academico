import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import {
    clearToken,
    getToken,
    isTokenValid,
    msHastaVencimiento,
    saveToken,
    userFromToken,
} from '../services/session';
import { AuthContext } from './authContext';

function tokenInicial() {
    const token = getToken();
    if (isTokenValid(token)) return token;
    clearToken();
    return null;
}

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(tokenInicial);
    const user = useMemo(() => userFromToken(token), [token]);

    const iniciarSesion = useCallback((nuevoToken) => {
        saveToken(nuevoToken);
        setToken(nuevoToken);
    }, []);

    const logout = useCallback(() => {
        clearToken();
        setToken(null);
    }, []);

    // Cierra la sesión en el momento en que vence el token
    useEffect(() => {
        if (!token) return undefined;
        const timer = window.setTimeout(logout, Math.max(msHastaVencimiento(token), 0));
        return () => window.clearTimeout(timer);
    }, [token, logout]);

    const login = useCallback(async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        iniciarSesion(data.token);
    }, [iniciarSesion]);

    const register = useCallback(async (datos) => {
        const { data } = await api.post('/auth/register', datos);
        iniciarSesion(data.token);
    }, [iniciarSesion]);

    const loginConGoogle = useCallback(async (credential) => {
        const { data } = await api.post('/auth/google', { credential });
        iniciarSesion(data.token);
    }, [iniciarSesion]);

    const value = useMemo(
        () => ({ token, user, login, register, loginConGoogle, logout }),
        [token, user, login, register, loginConGoogle, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
