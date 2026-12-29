import { useState, useContext } from 'react';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { isProfileComplete } from '../../../utils/roleUtils';
import { PASSWORD_LOGIN_ENABLED } from '../../../utils/authConfig';
import api from '../../../utils/api';

// Google's script is large, so it loads only on this page
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '613301631751-4m4t7be6u5cc37j651lco62j2p57564n.apps.googleusercontent.com';

/**
 * Temporary: existing users log in with email/mobile + password, or Google,
 * while SMS codes are not available. Controlled by PASSWORD_LOGIN_ENABLED.
 */
const PasswordLogin = () => {
    const { t } = useLanguage();
    const { user, loading, login } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const from = location.state?.from?.pathname
        ? location.state.from.pathname + (location.state.from.search || '')
        : '/';

    if (!PASSWORD_LOGIN_ENABLED) return <Navigate to="/login" replace state={location.state} />;
    if (!loading && user) return <Navigate to={isProfileComplete(user) ? from : '/onboarding'} replace />;

    const finish = (data) => {
        login(data);
        if (!isProfileComplete(data.user)) {
            navigate('/onboarding', { replace: true, state: { from: location.state?.from } });
        } else {
            toast.success(t.loginSuccess || 'Logged in');
            navigate(from, { replace: true });
        }
    };

    const submit = async (e) => {
        e.preventDefault();
        const id = identifier.trim();
        if (!id || !password) {
            setError(t.pwdErrMissing || 'Enter your email or mobile number and password.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const { data } = await api.post('/auth/login', { identifier: id, email: id, password });
            finish(data);
        } catch (err) {
            setError(err.response?.data?.msg || t.loginFail || 'Could not log in.');
            setBusy(false);
        }
    };

    const google = async (credentialResponse) => {
        setError('');
        try {
            const { data } = await api.post('/auth/google-login', { token: credentialResponse.credential });
            finish(data);
        } catch (err) {
            setError(err.response?.data?.msg || t.loginFail || 'Could not log in.');
        }
    };

    const field = 'w-full h-14 rounded-lg border bg-white px-4 text-lg text-text-primary outline-none focus-visible:!outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 placeholder:text-text-disabled';

    return (
        <div className="water-top min-h-[calc(100vh-4rem)] bg-white flex justify-center px-5 pt-14 pb-16 sm:pt-16">
            <div className="w-full max-w-sm">
                <Link to="/login" state={location.state} aria-label={t.back || 'Back'}
                    className="-ml-2 mb-6 inline-flex items-center h-12 px-2 text-text-secondary hover:text-text-primary">
                    <ArrowLeft size={22} />
                </Link>
                <h1 className="text-[1.75rem] leading-tight font-bold text-text-primary tracking-tight">
                    {t.pwdTitle || 'Log in with password'}
                </h1>
                <p className="mt-2 text-base text-text-secondary">{t.pwdHint || 'For accounts made before SMS login.'}</p>

                <form onSubmit={submit} noValidate className="mt-8 space-y-3">
                    <input
                        type="text"
                        autoComplete="username"
                        inputMode="email"
                        value={identifier}
                        onChange={(e) => { setIdentifier(e.target.value); setError(''); }}
                        placeholder={t.pwdIdentifier || 'Email or mobile number'}
                        aria-label={t.pwdIdentifier || 'Email or mobile number'}
                        className={`${field} ${error ? 'border-error' : 'border-border-strong'}`}
                    />
                    <div className="relative">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); setError(''); }}
                            placeholder={t.pwdPassword || 'Password'}
                            aria-label={t.pwdPassword || 'Password'}
                            className={`${field} pr-14 ${error ? 'border-error' : 'border-border-strong'}`}
                        />
                        <button type="button" onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? (t.pwdHide || 'Hide password') : (t.pwdShow || 'Show password')}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center text-text-tertiary">
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    </div>
                    {error && <p role="alert" className="text-sm text-error">{error}</p>}
                    <button type="submit" disabled={busy}
                        className="w-full h-14 rounded-lg bg-primary text-white text-lg font-semibold transition-opacity hover:opacity-90 disabled:opacity-50">
                        {busy ? (t.pwdLoggingIn || 'Logging in…') : (t.loginBtn || 'Log in')}
                    </button>
                </form>

                <div className="my-6 flex items-center gap-3 text-sm text-text-tertiary">
                    <span className="flex-1 h-px bg-surface-2" />{t.pwdOr || 'or'}<span className="flex-1 h-px bg-surface-2" />
                </div>
                <div className="flex justify-center">
                    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                        <GoogleLogin onSuccess={google} onError={() => setError(t.loginFail || 'Could not log in.')}
                            size="large" width="320" text="signin_with" shape="rectangular" />
                    </GoogleOAuthProvider>
                </div>

                <Link to="/forgot-password" className="mt-6 block text-center text-base font-semibold text-primary h-12 leading-[3rem]">
                    {t.pwdForgot || 'Forgot password?'}
                </Link>
            </div>
        </div>
    );
};

export default PasswordLogin;
