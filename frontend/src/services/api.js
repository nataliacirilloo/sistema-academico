import axios from 'axios';
import { clearToken, getToken } from './session';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8081').replace(/\/+$/, '');

export const LOGIN_EXPIRED_PATH = '/login?sesion=expirada';

// Descarga directa (Content-Disposition: attachment), por eso es un enlace y no una petición de Axios
export const PLANTILLA_EXCEL_URL = `${API_URL}/api/planes/plantilla-excel`;
export const urlExcelDelPlan = (slug) => `${API_URL}/api/planes-base/${encodeURIComponent(slug)}/excel`;

// Buscar o leer un plan con IA puede tardar cerca de un minuto
export const TIEMPO_ESPERA_IA_MS = 150_000;

const api = axios.create({
    baseURL: `${API_URL}/api`,
    headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Un 401 fuera de login/registro significa token vencido o inválido: se cierra la sesión
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const esPeticionDeAuth = error.config?.url?.startsWith('/auth/');
        if (error.response?.status === 401 && !esPeticionDeAuth) {
            clearToken();
            if (window.location.pathname !== '/login') {
                window.location.assign(LOGIN_EXPIRED_PATH);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
