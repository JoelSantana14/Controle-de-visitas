import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  X,
  Send,
  RefreshCw,
} from 'lucide-react';
import { ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginPageProps {
  theme?: ThemeMode;
}

export const LoginPage: React.FC<LoginPageProps> = () => {
  const {
    login,
    loginWithGoogle,
    resetPassword,
    pendingVerificationEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);

  // Forgot Password Modal State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [resetErrorMsg, setResetErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Por favor, informe seu e-mail e senha.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setVerificationNotice(null);

    const result = await login(email, password);
    if (!result.success) {
      setErrorMessage(result.error || 'Falha ao autenticar.');
    }
    setIsLoading(false);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setVerificationNotice(null);
    const result = await loginWithGoogle();
    if (!result.success) {
      setErrorMessage(result.error || 'Erro no login com Google.');
    }
    setIsLoading(false);
  };

  const handleResendVerification = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const res = await resendVerificationEmail();
    if (res.success) {
      setVerificationNotice(res.message || 'E-mail de verificação enviado.');
    } else {
      setErrorMessage(res.error || 'Não foi possível reenviar o e-mail.');
    }
    setIsLoading(false);
  };

  const handleCheckVerified = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const res = await refreshVerificationStatus();
    if (!res.verified && res.error) {
      setErrorMessage(res.error);
    }
    setIsLoading(false);
  };

  const handleSendRecoveryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) {
      setResetErrorMsg('Por favor, digite seu e-mail para receber o link.');
      return;
    }

    setIsResetting(true);
    setResetErrorMsg(null);
    setResetSuccessMsg(null);

    const result = await resetPassword(recoveryEmail);
    if (result.success) {
      setResetSuccessMsg(result.message || 'Solicitação enviada com sucesso!');
    } else {
      setResetErrorMsg(result.error || 'Não foi possível enviar o e-mail de recuperação.');
    }
    setIsResetting(false);
  };

  const openForgotPassword = () => {
    setRecoveryEmail(email.trim());
    setResetSuccessMsg(null);
    setResetErrorMsg(null);
    setIsForgotModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-rose-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-blue-900/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Branding */}
        <div className="text-center mb-5">
          <img
            src="/pwa-192x192.png"
            alt="Logo ImmoFlow"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover shadow-xl shadow-rose-950/50 mb-3 border border-rose-700/50 mx-auto"
          />
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            ImmoFlow
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
              CRM Imobiliário
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Gestão integrada de leads, plantão, crédito e vendas
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-6 sm:p-7 shadow-2xl backdrop-blur-md">
          <div className="mb-4 border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-rose-400" />
              Acesso Seguro ao Sistema
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Entre com sua conta Google ou com e-mail e senha verificados.
            </p>
          </div>

          {/* Pending Email Verification Gate */}
          {pendingVerificationEmail && (
            <div className="mb-4 p-4 rounded-xl bg-amber-950/60 border border-amber-800 text-amber-100 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-300">Verificação de E-mail Pendente</p>
                  <p className="mt-1 leading-relaxed text-amber-100/90">
                    Por segurança, confirme o link enviado para <strong>{pendingVerificationEmail}</strong> antes de acessar os dados do CRM.
                  </p>
                </div>
              </div>
              {verificationNotice && (
                <p className="text-emerald-300 font-medium">{verificationNotice}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCheckVerified}
                  disabled={isLoading}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Já verifiquei</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={isLoading}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg cursor-pointer"
                >
                  Reenviar link
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  disabled={isLoading}
                  className="px-3 py-1.5 text-slate-400 hover:text-white font-medium cursor-pointer"
                >
                  Trocar conta
                </button>
              </div>
            </div>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <span className="block font-medium">{errorMessage}</span>
              </div>
            </div>
          )}

          {/* Primary Google Sign-In */}
          <div className="mb-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-900 text-sm font-bold rounded-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Entrar com Conta Google</span>
            </button>
          </div>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-slate-900 px-2 text-slate-500 font-semibold">
                ou acesse com e-mail e senha
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                E-mail de Acesso
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu.email@imob.com"
                  autoComplete="email"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="text-xs text-rose-400 hover:text-rose-300 font-semibold underline transition-colors cursor-pointer"
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  required
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 mt-2 bg-gradient-to-r from-rose-900 to-rose-700 hover:from-rose-800 hover:to-rose-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-rose-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Autenticando...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Entrar com E-mail e Senha</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="text-center mt-5 space-y-3">
          <div>
            <PWAInstallButton variant="login" />
          </div>
          <p className="text-xs text-slate-500">
            ImmoFlow CRM &copy; {new Date().getFullYear()} &bull; Acesso protegido por autenticação verificada
          </p>
        </div>
      </div>

      {/* MODAL: ESQUECI MINHA SENHA */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-4 animate-in zoom-in-95 duration-150 relative">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-950/80 border border-rose-800/60 text-rose-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Recuperação de Acesso</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Enviaremos um link oficial de redefinição para o seu e-mail
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-800/90 text-emerald-200 text-xs space-y-1.5 animate-in fade-in">
                <div className="flex items-center gap-2 font-bold text-emerald-400 text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Solicitação Enviada</span>
                </div>
                <p className="leading-relaxed text-[11px] text-emerald-200/90">
                  {resetSuccessMsg}
                </p>
              </div>
            )}

            {resetErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{resetErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSendRecoveryEmail} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                Por segurança, a redefinição de senha exige validação por e-mail. Verifique sua pasta de <strong>Spam</strong> após o envio ou acesse via <strong>Conta Google</strong> se usar Gmail.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  E-mail Cadastrado
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="seu.email@imob.com"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl transition-all cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="flex-1 py-2 px-3 text-xs font-bold text-white bg-gradient-to-r from-rose-900 to-rose-700 hover:from-rose-800 hover:to-rose-600 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isResetting ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar Link por E-mail</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
