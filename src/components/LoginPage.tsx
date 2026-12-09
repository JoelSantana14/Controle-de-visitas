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
  Building2,
} from 'lucide-react';
import { ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import heroArchImg from '../assets/images/immoflow_luxury_architecture_hero_1796852755591.jpg';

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
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F17] grid lg:grid-cols-12">
      {/* Left Architectural Showcase Column */}
      <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-12 overflow-hidden bg-slate-950">
        {!heroImgFailed ? (
          <img
            src={heroArchImg}
            alt="Fachada residencial contemporânea ao entardecer"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-rose-950 via-slate-950 to-slate-900 flex items-center justify-center">
            <Building2 className="w-24 h-24 text-rose-900/40" />
          </div>
        )}

        {/* Measured Contrast Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/40" />

        {/* Top Brand Wordmark */}
        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="Logo ImmoFlow"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-white/20 shadow-md"
          />
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
            ImmoFlow
          </span>
        </div>

        {/* Bottom Editorial Statement */}
        <div className="relative z-10 max-w-xl space-y-4">
          <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
            Gestão imobiliária precisa, do primeiro atendimento à assinatura.
          </h1>
          <p className="text-sm xl:text-base text-slate-200/90 leading-relaxed max-w-lg">
            Centralize a captação de leads, visitas ao plantão, análise documental de pastas, aprovação bancária e comissões de equipes e imobiliárias parceiras.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-300 font-medium">
            <span>Funil & Roleta</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Pastas & Crédito</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>VGV em Tempo Real</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-5 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Header Branding */}
          <div className="flex lg:hidden items-center justify-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Logo ImmoFlow"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm"
            />
            <span className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ImmoFlow
            </span>
          </div>

          <div className="bg-white dark:bg-[#111622] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="space-y-1 border-b border-slate-200/80 dark:border-slate-800 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Acessar Painel Comercial
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Entre com sua conta Google ou credenciais verificadas.
              </p>
            </div>

            {/* Pending Email Verification Gate */}
            {pendingVerificationEmail && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Verificação de E-mail Pendente</p>
                    <p className="mt-1 leading-relaxed opacity-90">
                      Confirme o link enviado para <strong>{pendingVerificationEmail}</strong> antes de acessar os dados do CRM.
                    </p>
                  </div>
                </div>
                {verificationNotice && (
                  <p className="text-emerald-700 dark:text-emerald-300 font-medium">{verificationNotice}</p>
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
                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-lg cursor-pointer"
                  >
                    Reenviar link
                  </button>
                  <button
                    type="button"
                    onClick={() => logout()}
                    disabled={isLoading}
                    className="px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium cursor-pointer"
                  >
                    Trocar conta
                  </button>
                </div>
              </div>
            )}

            {/* Error Message Box */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed font-medium">{errorMessage}</div>
              </div>
            )}

            {/* Primary Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 text-sm font-semibold rounded-xl flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white dark:bg-[#111622] px-3 text-slate-400 dark:text-slate-500">
                  ou entre com e-mail
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  E-mail de Acesso
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@imob.com"
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-rose-800 focus:ring-1 focus:ring-rose-800 transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={openForgotPassword}
                    className="text-xs text-rose-800 dark:text-rose-400 hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    autoComplete="current-password"
                    required
                    className="w-full pl-10 pr-11 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-rose-800 focus:ring-1 focus:ring-rose-800 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 mt-1 bg-rose-900 hover:bg-rose-800 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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

          <div className="flex flex-col items-center gap-3 text-center">
            <PWAInstallButton variant="login" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ImmoFlow © {new Date().getFullYear()} · Autenticação protegida em nuvem
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: ESQUECI MINHA SENHA */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150 relative">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Recuperação de Acesso</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Enviaremos um link oficial de redefinição para o seu e-mail
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs space-y-1.5 animate-in fade-in">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Solicitação Enviada</span>
                </div>
                <p className="leading-relaxed text-xs opacity-90">{resetSuccessMsg}</p>
              </div>
            )}

            {resetErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{resetErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSendRecoveryEmail} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                A redefinição por link exige que o provedor <strong>E-mail/senha</strong> esteja ativo no Firebase Console e que você abra sempre o e-mail mais recente. Se sua conta for Gmail, você também pode entrar imediatamente pelo botão <strong>Entrar com Conta Google</strong>.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  E-mail Cadastrado
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="seu.email@imob.com"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-rose-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-rose-900 hover:bg-rose-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isResetting ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar Link</span>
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
