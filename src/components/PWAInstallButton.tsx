import React, { useState } from 'react';
import { Download, MonitorSmartphone, X, Share, Check, Copy } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'login';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'navbar' }) => {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const appAccessUrl =
    typeof window !== 'undefined'
      ? window.location.origin.replace('://ais-dev-', '://ais-pre-')
      : '';

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appAccessUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <>
      {variant === 'login' ? (
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-700/80 bg-slate-900/80 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-all cursor-pointer shadow-sm"
        >
          <MonitorSmartphone className="w-4 h-4 text-rose-400" />
          <span>Instalar App no Dispositivo</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          title="Instalar ImmoFlow na área de trabalho ou tela inicial"
          className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/80 rounded-lg transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Instalar App</span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Logo ImmoFlow"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-rose-900/30 shadow-md"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Instalar ImmoFlow CRM
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Salve como aplicativo na área de trabalho ou celular
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Share className="w-4 h-4 text-rose-600" />
                  Como instalar no iPhone / iPad (Safari):
                </p>
                <p>1. Abra o link de acesso diretamente no <strong>Safari</strong>.</p>
                <p>2. Toque no botão <strong>Compartilhar</strong> na barra inferior ou superior.</p>
                <p>3. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-900 dark:text-white">
                  Como instalar na Área de Trabalho (PC, Mac ou Android):
                </p>
                {isEmbedded && (
                  <p className="text-amber-700 dark:text-amber-300 font-medium">
                    Você está visualizando o app incorporado. Abra o link abaixo diretamente em uma nova guia do Chrome ou Edge para ativar o botão de instalação do navegador:
                  </p>
                )}
                <p>1. Acesse o link direto no <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong>.</p>
                <p>2. Clique no ícone de <strong>Instalar ImmoFlow</strong> no canto direito da barra de endereços (ou acesse o menu <strong>⋮ &gt; Transmitir, salvar e compartilhar &gt; Instalar página como app</strong>).</p>
                <p>3. No Android, toque no menu <strong>⋮ &gt; Instalar aplicativo</strong>.</p>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Link Direto de Acesso
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={appAccessUrl}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 select-all"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="px-3 py-2 rounded-xl bg-rose-900 hover:bg-rose-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
