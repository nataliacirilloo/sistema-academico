import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import { ToastProvider } from './context/ToastProvider';
import ProtectedRoute from './components/layout/ProtectedRoute';
import DashboardPage from './pages/DashboardPage';
import DemoPage from './pages/DemoPage';
import LandingPage from './pages/LandingPage';
import { PrivacidadPage, TerminosPage } from './pages/LegalPage';
import LoginPage from './pages/LoginPage';
import PlanPublicoPage from './pages/PlanPublicoPage';
import RegisterPage from './pages/RegisterPage';

function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <Router>
                    <Routes>
                        {/* Públicas e indexables */}
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/planes/:slug" element={<PlanPublicoPage />} />
                        <Route path="/demo" element={<DemoPage />} />
                        <Route path="/demo/:slug" element={<DemoPage />} />
                        <Route path="/privacidad" element={<PrivacidadPage />} />
                        <Route path="/terminos" element={<TerminosPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />

                        <Route element={<ProtectedRoute />}>
                            <Route path="/dashboard" element={<DashboardPage />} />
                        </Route>

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Router>
            </ToastProvider>
        </AuthProvider>
    );
}

export default App;
