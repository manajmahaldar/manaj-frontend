import { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { isProfileComplete } from '../../../utils/roleUtils';
import api from '../../../utils/api';
import { PASSWORD_LOGIN_ENABLED } from '../../../utils/authConfig';
import AuthBackground from '../components/AuthBackground';
import { HelpButtons } from '../../../components/common/HelpSection';

const RESEND_SECONDS = 30;
const isValidMobile = (value) => /^[6-9]\d{9}$/.test(value);

/**
 * Phone login: one screen for the number, one for the OTP.
 * New users continue to /onboarding; returning users go back to where they came from.
 */
const Login = () => {
    const { t } = useLanguage();
    const { user, loading, login } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    // Where to go after login, including ?query (e.g. a post with ?contact=whatsapp)
    const from = location.state?.from?.pathname
        ? location.state.from.pathname + (location.state.from.search || '')
        : '/';

    const [step, setStep] = useState('phone');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpLength, setOtpLength] = useState(4);
    const [testCode, setTestCode] = useState(''); // from the server, only while SMS is not connected
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [smsUnavailable, setSmsUnavailable] = useState(false);

    // Resend countdown
    useEffect(() => {
        if (secondsLeft <= 0) return undefined;
        const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
        return () => clearTimeout(id);
    }, [secondsLeft]);

    const requestOtp = async () => {
        if (!isValidMobile(phone)) {
            setError(t.authInvalidPhone || 'Enter a valid 10-digit mobile number');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const res = await api.post('/auth/send-otp', { mobile: phone });
            setOtpLength(res.data?.otpLength || 4);
            setTestCode(res.data?.testCode || '');
            setOtp('');
            setStep('otp');
            setSecondsLeft(RESEND_SECONDS);
        } catch (err) {
            // 503: SMS codes are not switched on yet (production before MSG91 is connected)
            if (err.response?.status === 503 && PASSWORD_LOGIN_ENABLED) {
                setSmsUnavailable(true);
                return;
            }
            setError(err.response?.data?.msg || t.authSendFailed || 'Could not send the code. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const verifyOtp = useCallback(async (code) => {
        setBusy(true);
        setError('');
        try {
            const res = await api.post('/auth/verify-otp', { mobile: phone, otp: code });
            const nextUser = { ...res.data.user, profileComplete: res.data.profileComplete };
            login({ ...res.data, user: nextUser });
            if (!isProfileComplete(nextUser)) {
                navigate('/onboarding', { replace: true, state: { from: location.state?.from } });
            } else {
                toast.success(t.loginSuccess || 'Logged in');
                navigate(from, { replace: true });
            }
        } catch (err) {
            setOtp('');
            setError(err.response?.data?.msg || t.loginFail || 'Invalid code');
            setBusy(false);
        }
    }, [phone, login, navigate, from, location.state, t]);

    // Auto-submit once every digit is in
    useEffect(() => {
        if (step === 'otp' && otp.length === otpLength && !busy) verifyOtp(otp);
    }, [otp, otpLength, step, busy, verifyOtp]);

    // Android Chrome: read the code from the SMS automatically (Web OTP API)
    useEffect(() => {
        if (step !== 'otp' || !('OTPCredential' in window)) return undefined;
        const controller = new AbortController();
        navigator.credentials
            .get({ otp: { transport: ['sms'] }, signal: controller.signal })
            .then((credential) => {
                if (credential?.code) setOtp(credential.code.replace(/\D/g, '').slice(0, otpLength));
            })
            .catch(() => {});
        return () => controller.abort();
    }, [step, otpLength]);

    if (!loading && user) {
        return <Navigate to={isProfileComplete(user) ? '/' : '/onboarding'} replace />;
    }

    const changeNumber = () => {
        setStep('phone');
        setOtp('');
        setError('');
    };

    return (
        <div className="water-top relative min-h-[calc(100vh-4rem)] bg-white flex justify-center px-5 pt-12 pb-32 lg:pb-16 sm:pt-20">
            <AuthBackground />
            <div className="relative w-full max-w-sm">
                {step === 'phone' ? (
                    <form
                        onSubmit={(e) => { e.preventDefault(); requestOtp(); }}
                        noValidate
                    >
                        <h1 className="text-[1.75rem] leading-tight font-bold text-text-primary tracking-tight">
                            {t.authPhoneTitle || 'Enter your mobile number'}
                        </h1>
                        <p className="mt-2 text-base text-text-secondary">
                            {t.authPhoneHint || 'We will send you a code by SMS'}
                        </p>

                        <label htmlFor="mobile" className="sr-only">{t.authPhoneTitle || 'Mobile number'}</label>
                        <div
                            className={`mt-8 flex items-center h-14 rounded-lg border bg-white transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 ${error ? 'border-error' : 'border-border-strong'}`}
                        >
                            <span className="pl-4 pr-3 text-lg font-semibold text-text-primary border-r border-border select-none">+91</span>
                            <input
                                id="mobile"
                                type="tel"
                                inputMode="numeric"
                                autoComplete="tel-national"
                                autoFocus
                                maxLength={10}
                                placeholder="98765 43210"
                                value={phone}
                                onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setError(''); }}
                                className="flex-1 min-w-0 h-full px-3 bg-transparent text-lg font-semibold tracking-wide text-text-primary placeholder:text-text-disabled placeholder:font-normal outline-none focus-visible:!outline-none"
                            />
                        </div>
                        {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}

                        <button
                            type="submit"
                            disabled={busy || phone.length !== 10}
                            className="mt-6 w-full h-14 rounded-lg bg-primary text-white text-lg font-semibold transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {busy ? (t.authSending || 'Sending…') : (t.authGetOtp || 'Get OTP')}
                        </button>

                        {smsUnavailable && (
                            <p role="status" className="mt-4 p-4 rounded-lg bg-primary-muted text-base text-text-primary">
                                {t.smsComingSoon || 'SMS login is coming soon. Existing users can log in with password.'}
                            </p>
                        )}
                        {PASSWORD_LOGIN_ENABLED && (
                            <Link
                                to="/login/password"
                                state={location.state}
                                className={`mt-3 flex items-center justify-center h-12 rounded-lg text-base font-semibold text-primary transition-colors ${
                                    smsUnavailable ? 'border border-primary' : 'hover:underline'
                                }`}
                            >
                                {t.pwdLink || 'Existing user? Log in with password'}
                            </Link>
                        )}
                        {/* The Profile tab brings signed-out people here, so help is here too */}
                        <div className="mt-8 pt-6 border-t border-border">
                            <p className="mb-3 text-base text-text-secondary">{t.helpText || 'Need help? Call or WhatsApp us.'}</p>
                            <HelpButtons />
                        </div>
                    </form>
                ) : (
                    <div>
                        <button
                            type="button"
                            onClick={changeNumber}
                            className="-ml-2 mb-6 inline-flex items-center gap-1 h-12 px-2 text-text-secondary hover:text-text-primary"
                            aria-label={t.authChangeNumber || 'Change number'}
                        >
                            <ArrowLeft size={22} />
                        </button>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <h1 className="text-[1.75rem] leading-tight font-bold text-text-primary tracking-tight">
                                {t.authOtpTitle || 'Enter the code'}
                            </h1>
                            {testCode && (
                                <span className="inline-flex items-center h-10 px-3.5 rounded-lg bg-[#1E9E4F] text-white text-lg font-bold tracking-wider">
                                    OTP: {testCode}
                                </span>
                            )}
                        </div>
                        {testCode && <p className="mt-2 text-base font-medium text-text-primary">{t.authUseCode || 'No need to wait for an SMS. Type this code.'}</p>}
                        <p className="mt-2 text-base text-text-secondary">
                            {testCode ? (t.authYourNumber || 'Your number:') : (t.authOtpSentTo || 'Sent to')} <span className="font-semibold text-text-primary">+91 {phone.slice(0, 5)} {phone.slice(5)}</span>
                        </p>

                        <OtpInput
                            length={otpLength}
                            value={otp}
                            onChange={(v) => { setOtp(v); setError(''); }}
                            disabled={busy}
                            hasError={Boolean(error)}
                            label={t.authOtpTitle || 'Enter the code'}
                        />
                        {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}

                        <div className="mt-8 flex items-center justify-between text-base">
                            {testCode ? <span /> : secondsLeft > 0 ? (
                                <span className="text-text-tertiary">
                                    {t.authResendIn || 'Resend code in'} 0:{String(secondsLeft).padStart(2, '0')}
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    onClick={requestOtp}
                                    disabled={busy}
                                    className="h-12 font-semibold text-primary hover:underline disabled:opacity-40"
                                >
                                    {t.authResend || 'Resend code'}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={changeNumber}
                                className="h-12 font-semibold text-primary hover:underline"
                            >
                                {t.authChangeNumber || 'Change number'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

/**
 * One box per digit, backed by a single real input so paste and
 * SMS autofill (autocomplete="one-time-code") work everywhere.
 */
const OtpInput = ({ length, value, onChange, disabled, hasError, label }) => {
    const inputRef = useRef(null);
    const [focused, setFocused] = useState(true);

    useEffect(() => { inputRef.current?.focus(); }, []);

    return (
        <div className="relative mt-8" onClick={() => inputRef.current?.focus()}>
            <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label={label}
                maxLength={length}
                value={value}
                disabled={disabled}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-text"
            />
            <div className="flex gap-3" aria-hidden="true">
                {Array.from({ length }).map((_, i) => {
                    const active = focused && !disabled && i === Math.min(value.length, length - 1);
                    return (
                        <div
                            key={i}
                            className={`flex-1 max-w-[4rem] h-16 rounded-lg border-2 bg-white flex items-center justify-center text-2xl font-bold text-text-primary transition-colors ${
                                hasError ? 'border-error' : active ? 'border-primary' : value[i] ? 'border-border-strong' : 'border-border'
                            }`}
                        >
                            {value[i] || ''}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default Login;
