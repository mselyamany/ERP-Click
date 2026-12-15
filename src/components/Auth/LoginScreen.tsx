import React, { useEffect, useState } from 'react';
import { PendingOtpChallenge, useErp } from '../../context/ErpContext';
import { MessagingChannel } from '../../types/erp';
import { WhatsAppIcon } from '../Common/WhatsAppIcon';
import {
  MousePointerClick,
  Lock,
  User as UserIcon,
  Phone,
  Mail,
  MessageSquare,
  KeyRound,
  ShieldCheck,
  Clock,
  RefreshCw,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Moon,
  Sun,
  Languages,
  LogIn
} from 'lucide-react';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LoginScreen: React.FC = () => {
  const {
    login,
    sendLoginOtp,
    verifyLoginOtp,
    waPilotSettings,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    systemSettings
  } = useErp();

  const isAr = language === 'ar';
  const appName = systemSettings.appName || 'ERP Click';
  const useCustomBg = systemSettings.applyBackgroundToLogin !== false;
  const bgType = useCustomBg ? systemSettings.systemBackgroundType || 'default' : 'default';
  const loginBgStyle: React.CSSProperties =
    bgType === 'color' && systemSettings.systemBackgroundColor
      ? { backgroundColor: systemSettings.systemBackgroundColor }
      : bgType === 'gradient' && systemSettings.systemBackgroundGradient
      ? { backgroundImage: systemSettings.systemBackgroundGradient }
      : bgType === 'image' && systemSettings.systemBackgroundImageUrl
      ? {
          backgroundImage: `url("${systemSettings.systemBackgroundImageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }
      : {};
  const overlayOpacity = Math.max(0, Math.min(85, systemSettings.systemBackgroundOverlayOpacity ?? 35)) / 100;
  const logoSizeClass =
    systemSettings.systemLogoSize === 'lg'
      ? 'w-11 h-11'
      : systemSettings.systemLogoSize === 'sm'
      ? 'w-8 h-8'
      : 'w-9 h-9';
  const logoRoundClass = systemSettings.systemLogoRounded === false ? 'rounded-md' : 'rounded-xl';
  const showCustomLogo = Boolean(systemSettings.systemLogoUrl) && systemSettings.showLogoInLogin !== false;

  const otpCfg = waPilotSettings.otpConfig;
  const allowPhoneLogin = otpCfg?.allowPhoneLogin !== false;
  const otpEnabled = Boolean(otpCfg?.enabled);
  const configuredChannel: MessagingChannel =
    otpCfg?.channel === 'email' || otpCfg?.channel === 'sms' ? otpCfg.channel : 'whatsapp';

  const [loginMode, setLoginMode] = useState<'account' | 'phone'>('account');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  // Two-step OTP state
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [pendingOtp, setPendingOtp] = useState<PendingOtpChallenge | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpExpiryRemaining, setOtpExpiryRemaining] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExhausted, setOtpExhausted] = useState(false);

  useEffect(() => {
    if (!allowPhoneLogin && loginMode === 'phone') {
      setLoginMode('account');
    }
  }, [allowPhoneLogin, loginMode]);

  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutRemaining(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutRemaining]);

  useEffect(() => {
    if (step !== 'otp' || otpExpiryRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setOtpExpiryRemaining(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, otpExpiryRemaining]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const getChannelMeta = (ch: MessagingChannel) => {
    if (ch === 'email') {
      return {
        labelAr: 'البريد الإلكتروني',
        labelEn: 'Email',
        icon: Mail,
        badgeCls:
          'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
      };
    }
    if (ch === 'sms') {
      return {
        labelAr: 'رسالة نصية SMS',
        labelEn: 'SMS',
        icon: MessageSquare,
        badgeCls:
          'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
      };
    }
    return {
      labelAr: 'واتساب',
      labelEn: 'WhatsApp',
      icon: WhatsAppIcon,
      badgeCls:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
    };
  };

  const handleBackToCredentials = () => {
    setStep('credentials');
    setPendingOtp(null);
    setChallengeId('');
    setMaskedTarget('');
    setOtpCode('');
    setErrorMsg('');
    setOtpExpiryRemaining(0);
    setOtpExhausted(false);
    setPassword('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemaining > 0 || sendingOtp) return;
    setErrorMsg('');

    const activeMode = allowPhoneLogin ? loginMode : 'account';
    const result = login(identifier, password, { mode: activeMode });

    if (result.success) {
      setFailedAttempts(0);
      return;
    }

    if (result.requiresOtp && result.pendingOtp) {
      const challenge = result.pendingOtp;
      setSendingOtp(true);
      try {
        const sendRes = await sendLoginOtp(challenge);
        if (sendRes.ok && sendRes.challengeId) {
          setPendingOtp(challenge);
          setChallengeId(sendRes.challengeId);
          setMaskedTarget(sendRes.maskedTarget || challenge.maskedTarget);
          setOtpExpiryRemaining(
            sendRes.expiresInSeconds || (challenge.settings.otpConfig?.expiryMinutes || 5) * 60
          );
          setResendCooldown(
            sendRes.resendCooldownSeconds || challenge.settings.otpConfig?.resendCooldownSeconds || 30
          );
          setOtpCode('');
          setOtpExhausted(false);
          setFailedAttempts(0);
          setErrorMsg('');
          setStep('otp');
        } else {
          if (typeof sendRes.retryAfterSeconds === 'number' && sendRes.retryAfterSeconds > 0) {
            setResendCooldown(sendRes.retryAfterSeconds);
          }
          setErrorMsg(
            sendRes.error ||
              (isAr
                ? 'تعذر إرسال رمز التحقق (OTP). يرجى المحاولة مرة أخرى.'
                : 'Failed to send OTP code. Please try again.')
          );
        }
      } finally {
        setSendingOtp(false);
      }
      return;
    }

    if (result.error) {
      const nextFails = failedAttempts + 1;
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setFailedAttempts(0);
        setLockoutRemaining(LOCKOUT_SECONDS);
        setErrorMsg(
          isAr
            ? `تم إيقاف محاولات الدخول مؤقتاً لمدة ${LOCKOUT_SECONDS} ثانية بعد تكرار المحاولات الفاشلة.`
            : `Too many failed attempts. Sign-in is temporarily locked for ${LOCKOUT_SECONDS} seconds.`
        );
      } else {
        setFailedAttempts(nextFails);
        setErrorMsg(result.error);
      }
      setPassword('');
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOtp || !challengeId || verifyingOtp || sendingOtp) return;
    if (otpExpiryRemaining <= 0) {
      setErrorMsg(
        isAr ? 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد.' : 'OTP code expired, please request a new code.'
      );
      return;
    }
    const cleanCode = otpCode.trim();
    if (!cleanCode) {
      setErrorMsg(isAr ? 'يرجى إدخال رمز التحقق أولاً.' : 'Please enter the verification code.');
      return;
    }

    setVerifyingOtp(true);
    setErrorMsg('');
    try {
      const verifyRes = await verifyLoginOtp(pendingOtp, challengeId, cleanCode);
      if (verifyRes.success) {
        setStep('credentials');
        setPendingOtp(null);
        setChallengeId('');
        setOtpCode('');
        return;
      }
      if (verifyRes.expired) {
        setOtpExpiryRemaining(0);
      }
      if (verifyRes.exhausted) {
        setOtpExhausted(true);
      }
      setOtpCode('');
      setErrorMsg(
        verifyRes.error || (isAr ? 'رمز التحقق غير صحيح.' : 'Invalid OTP verification code.')
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingOtp || sendingOtp || resendCooldown > 0) return;
    setSendingOtp(true);
    setErrorMsg('');
    try {
      const sendRes = await sendLoginOtp(pendingOtp);
      if (sendRes.ok && sendRes.challengeId) {
        setChallengeId(sendRes.challengeId);
        setMaskedTarget(sendRes.maskedTarget || pendingOtp.maskedTarget);
        setOtpExpiryRemaining(
          sendRes.expiresInSeconds || (pendingOtp.settings.otpConfig?.expiryMinutes || 5) * 60
        );
        setResendCooldown(
          sendRes.resendCooldownSeconds || pendingOtp.settings.otpConfig?.resendCooldownSeconds || 30
        );
        setOtpCode('');
        setOtpExhausted(false);
      } else {
        if (typeof sendRes.retryAfterSeconds === 'number' && sendRes.retryAfterSeconds > 0) {
          setResendCooldown(sendRes.retryAfterSeconds);
        }
        setErrorMsg(
          sendRes.error ||
            (isAr ? 'تعذر إعادة إرسال رمز التحقق.' : 'Unable to resend OTP verification code.')
        );
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const activeStepChannelMeta = pendingOtp
    ? getChannelMeta(pendingOtp.channel)
    : getChannelMeta(configuredChannel);
  const ActiveChannelIcon = activeStepChannelMeta.icon;
  const expectedCodeLength = pendingOtp?.settings.otpConfig?.codeLength || otpCfg?.codeLength || 6;

  return (
    <div
      style={loginBgStyle}
      className={`relative min-h-screen flex flex-col justify-between text-slate-900 dark:text-slate-100 p-4 sm:p-6 antialiased ${
        bgType === 'default' ? 'bg-slate-50 dark:bg-slate-950' : ''
      }`}
    >
      {bgType === 'image' && systemSettings.systemBackgroundImageUrl && overlayOpacity > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 bg-white dark:bg-slate-950"
          style={{ opacity: overlayOpacity }}
        />
      )}

      {/* Top Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {showCustomLogo ? (
            <div
              className={`${logoSizeClass} ${logoRoundClass} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-xs`}
            >
              <img
                src={systemSettings.systemLogoUrl}
                alt={appName}
                className={`w-full h-full ${
                  systemSettings.systemLogoFit === 'cover' ? 'object-cover' : 'object-contain p-0.5'
                }`}
              />
            </div>
          ) : (
            <div className={`w-9 h-9 ${logoRoundClass} bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs`}>
              <MousePointerClick className="w-5 h-5" />
            </div>
          )}
          <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            {appName}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDarkMode(prev => !prev)}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isAr ? (darkMode ? 'الوضع النهاري' : 'الوضع الليلي') : darkMode ? 'Light Mode' : 'Dark Mode'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setLanguage(isAr ? 'en' : 'ar')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{isAr ? 'EN' : 'عربي'}</span>
          </button>
        </div>
      </div>

      {/* Centered Clean Sign-In Card */}
      <div className="relative z-10 w-full max-w-md mx-auto my-8 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5 text-center">
          {showCustomLogo ? (
            <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-3 overflow-hidden">
              <img
                src={systemSettings.systemLogoUrl}
                alt={appName}
                className={`w-full h-full ${
                  systemSettings.systemLogoFit === 'cover' ? 'object-cover' : 'object-contain p-1'
                }`}
              />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
              {step === 'otp' ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
          )}
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {step === 'otp'
              ? isAr
                ? 'التحقق برمز الدخول (OTP)'
                : 'Two-Step OTP Verification'
              : isAr
              ? 'تسجيل الدخول'
              : 'Sign In'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {step === 'otp'
              ? isAr
                ? `تم إرسال رمز تحقق مكوّن من ${expectedCodeLength} أرقام إلى حسابك`
                : `A ${expectedCodeLength}-digit verification code was sent to your account`
              : loginMode === 'phone' && allowPhoneLogin
              ? isAr
                ? 'أدخل رقم التليفون المسجل وكلمة المرور للدخول إلى النظام'
                : 'Enter your registered phone number and password to sign in'
              : isAr
              ? 'أدخل البريد الإلكتروني أو اسم المستخدم وكلمة المرور للدخول إلى النظام'
              : 'Enter your email or username and password to sign in'}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {errorMsg}
              {lockoutRemaining > 0 && ` (${lockoutRemaining}s)`}
            </span>
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Login Mode Switcher (Account vs Phone Number) */}
            {allowPhoneLogin && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    if (loginMode !== 'account') {
                      setLoginMode('account');
                      setIdentifier('');
                      setErrorMsg('');
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    loginMode === 'account'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isAr ? 'البريد / اسم المستخدم' : 'Account / Email'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (loginMode !== 'phone') {
                      setLoginMode('phone');
                      setIdentifier('');
                      setErrorMsg('');
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    loginMode === 'phone'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isAr ? 'رقم التليفون' : 'Phone Number'}</span>
                </button>
              </div>
            )}

            {/* Identifier Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {loginMode === 'phone' && allowPhoneLogin
                  ? isAr
                    ? 'رقم التليفون'
                    : 'Phone Number'
                  : isAr
                  ? 'البريد الإلكتروني أو اسم المستخدم'
                  : 'Email or Username'}
              </label>
              <div className="relative">
                {loginMode === 'phone' && allowPhoneLogin ? (
                  <Phone
                    className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? 'right-3' : 'left-3'
                    }`}
                  />
                ) : (
                  <UserIcon
                    className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? 'right-3' : 'left-3'
                    }`}
                  />
                )}
                <input
                  key={loginMode}
                  type={loginMode === 'phone' && allowPhoneLogin ? 'tel' : 'text'}
                  dir={
                    loginMode === 'phone' && allowPhoneLogin
                      ? identifier
                        ? 'ltr'
                        : isAr
                        ? 'rtl'
                        : 'ltr'
                      : isAr
                      ? 'rtl'
                      : 'ltr'
                  }
                  required
                  autoFocus
                  disabled={lockoutRemaining > 0 || sendingOtp}
                  autoComplete={loginMode === 'phone' && allowPhoneLogin ? 'tel' : 'username'}
                  value={identifier}
                  onChange={e => {
                    setIdentifier(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={
                    loginMode === 'phone' && allowPhoneLogin
                      ? isAr
                        ? 'أدخل رقم تليفونك'
                        : 'Enter your phone number'
                      : isAr
                      ? 'أدخل البريد الإلكتروني أو اسم المستخدم'
                      : 'Enter email or username'
                  }
                  className={`w-full py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 ${
                    isAr ? 'pr-10 pl-3 text-right' : 'pl-10 pr-3 text-left'
                  } ${loginMode === 'phone' && allowPhoneLogin && identifier ? 'font-mono' : ''}`}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <Lock
                  className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isAr ? 'right-3' : 'left-3'
                  }`}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={lockoutRemaining > 0 || sendingOtp}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="••••••••"
                  className={`w-full py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono focus:outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 ${
                    isAr ? 'pr-10 pl-10' : 'pl-10 pr-10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className={`absolute top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors ${
                    isAr ? 'left-2' : 'right-2'
                  }`}
                  title={showPassword ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : isAr ? 'إظهار كلمة المرور' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Active OTP Notice */}
            {otpEnabled && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {isAr
                    ? `التحقق الإلزامي عبر OTP مفعّل (${activeStepChannelMeta.labelAr})`
                    : `Mandatory OTP enabled (${activeStepChannelMeta.labelEn})`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={lockoutRemaining > 0 || sendingOtp}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-slate-400 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              {sendingOtp ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isAr ? 'جاري إرسال رمز التحقق...' : 'Sending verification code...'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>
                    {lockoutRemaining > 0
                      ? isAr
                        ? `محظور مؤقتاً (${lockoutRemaining}ث)`
                        : `Locked (${lockoutRemaining}s)`
                      : isAr
                      ? 'تسجيل الدخول'
                      : 'Sign In'}
                  </span>
                  {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            {/* Target & Channel Info Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr ? 'الحساب' : 'Account'}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {pendingOtp?.userName}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${activeStepChannelMeta.badgeCls}`}
                >
                  <ActiveChannelIcon className="w-3.5 h-3.5" />
                  <span>{isAr ? activeStepChannelMeta.labelAr : activeStepChannelMeta.labelEn}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {isAr ? 'تم الإرسال إلى:' : 'Sent to:'}
                </span>
                <span dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-100">
                  {maskedTarget || pendingOtp?.maskedTarget}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isAr ? 'صلاحية الرمز:' : 'Code expires in:'}</span>
                </span>
                <span
                  dir="ltr"
                  className={`font-mono font-bold ${
                    otpExpiryRemaining <= 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : otpExpiryRemaining <= 60
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {otpExpiryRemaining > 0
                    ? formatCountdown(otpExpiryRemaining)
                    : isAr
                    ? 'منتهي الصلاحية'
                    : 'Expired'}
                </span>
              </div>
            </div>

            {/* OTP Code Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {isAr ? `رمز التحقق (${expectedCodeLength} أرقام)` : `Verification Code (${expectedCodeLength} digits)`}
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                dir="ltr"
                maxLength={expectedCodeLength}
                disabled={verifyingOtp || sendingOtp || otpExpiryRemaining <= 0 || otpExhausted}
                value={otpCode}
                onChange={e => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, expectedCodeLength);
                  setOtpCode(digitsOnly);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={'•'.repeat(expectedCodeLength)}
                className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-center text-lg font-extrabold tracking-[0.45em] focus:outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
              />
            </div>

            {/* Confirm OTP Button */}
            <button
              type="submit"
              disabled={
                verifyingOtp ||
                sendingOtp ||
                otpExpiryRemaining <= 0 ||
                otpExhausted ||
                otpCode.trim().length < 4
              }
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:bg-slate-400 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              {verifyingOtp ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isAr ? 'جاري التحقق...' : 'Verifying...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isAr ? 'تأكيد وتسجيل الدخول' : 'Verify & Sign In'}</span>
                </>
              )}
            </button>

            {/* Secondary Actions */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={sendingOtp || verifyingOtp || resendCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sendingOtp ? 'animate-spin' : ''}`} />
                <span>
                  {resendCooldown > 0
                    ? isAr
                      ? `إعادة الإرسال (${resendCooldown}ث)`
                      : `Resend (${resendCooldown}s)`
                    : isAr
                    ? 'إعادة إرسال الرمز'
                    : 'Resend Code'}
                </span>
              </button>

              <button
                type="button"
                disabled={sendingOtp || verifyingOtp}
                onClick={handleBackToCredentials}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
              >
                {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                <span>{isAr ? 'تغيير الحساب' : 'Change Account'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 w-full max-w-md mx-auto text-center text-[11px] text-slate-500 dark:text-slate-400">
        {appName} · {isAr ? systemSettings.appSubtitleAr || 'نظام إدارة الشركات المتكامل' : systemSettings.appSubtitleEn || 'Enterprise Resource Planning'}
      </div>
    </div>
  );
};
