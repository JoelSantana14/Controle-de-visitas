import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, X, Shield, Mail, Clock } from 'lucide-react';
import { ThemeMode } from '../types';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: ThemeMode;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  theme = 'bordo'
}) => {
  const { currentUser, changePassword, updateSecuritySettings } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'password' | 'security'>('password');

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Security settings state
  const [alternativeEmail, setAlternativeEmail] = useState('');
  const [passwordExpiryDays, setPasswordExpiryDays] = useState<number>(90);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setAlternativeEmail(currentUser.alternativeEmail || '');
      setPasswordExpiryDays(currentUser.passwordExpiryDays !== undefined ? currentUser.passwordExpiryDays : 90);
    }
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError('A nova senha deve possuir pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('As duas senhas digitadas não coincidem.');
      return;
    }

    setIsLoading(true);
    const res = await changePassword(newPassword);
    setIsLoading(false);

    if (res.success) {
      setSuccess('Senha alterada com sucesso!');
      setTimeout(() => {
        setSuccess(null);
        setNewPassword('');
        setConfirmPassword('');
        onClose();
      }, 1500);
    } else {
      setError(res.error || 'Não foi possível alterar a senha.');
    }
  };

  const handleSecuritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    setIsLoading(true);
    const res = await updateSecuritySettings({
      alternativeEmail,
      passwordExpiryDays,
    });
    setIsLoading(false);

    if (res.success) {
      setSuccess('Configurações de segurança atualizadas com sucesso!');
      setTimeout(() => {
        setSuccess(null);
      }, 2000);
    } else {
      setError(res.error || 'Não foi possível atualizar as configurações.');
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccess(null);
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-400 flex items-center justify-center shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Segurança e Senha
              </h3>
              <p className="text-xs text-slate-500">
                {currentUser?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => { setActiveTab('password'); setError(null); setSuccess(null); }}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'password'
                ? 'border-rose-600 text-rose-600 dark:text-rose-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Alterar Senha</span>
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('security'); setError(null); setSuccess(null); }}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'security'
                ? 'border-rose-600 text-rose-600 dark:text-rose-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>E-mail Alternativo & Validade</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          
          {/* Success Banner */}
          {success && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold">{success}</span>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: CHANGE PASSWORD */}
          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs text-slate-600 dark:text-slate-400">
                Digite sua nova senha abaixo. Ela substituirá a senha atual imediatamente.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nova Senha
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                    className="w-full pl-3 pr-10 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirmar Nova Senha
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  required
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 text-xs font-semibold text-white bg-rose-900 hover:bg-rose-800 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? 'Salvando...' : 'Atualizar Senha'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: ALTERNATIVE EMAIL & PERIODIC PASSWORD EXPIRY CONFIG */}
          {activeTab === 'security' && (
            <form onSubmit={handleSecuritySubmit} className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Configure um <strong>E-mail Alternativo</strong> de contato de recuperação e defina o intervalo para <strong>Alteração Periódica de Senha</strong>.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  E-mail Alternativo (Contato de Recuperação)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={alternativeEmail}
                    onChange={(e) => setAlternativeEmail(e.target.value)}
                    placeholder="email.alternativo@provedor.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Registrado para contato administrativo em caso de perda de acesso ao e-mail principal.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-500" />
                  <span>Alteração Periódica de Senha (Validade)</span>
                </label>
                <select
                  value={passwordExpiryDays}
                  onChange={(e) => setPasswordExpiryDays(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                >
                  <option value={30}>A cada 30 dias (Recomendado para Alta Segurança)</option>
                  <option value={60}>A cada 60 dias</option>
                  <option value={90}>A cada 90 dias (Padrão Corporativo)</option>
                  <option value={180}>A cada 180 dias</option>
                  <option value={0}>Nunca expirar (Desativado)</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Define o prazo para lembrete e obrigatoriedade de redefinição periódica de senha.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 text-xs font-semibold text-white bg-rose-900 hover:bg-rose-800 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? 'Salvando...' : 'Salvar Configurações'}
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
