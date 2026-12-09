import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Kanban,
  Users,
  Building2,
  FileText,
  Sparkles,
  UserPlus,
  Download,
  Upload,
  Palette,
  Check,
  CheckSquare,
  LogOut,
  KeyRound,
  ChevronDown,
  Shuffle,
  Sun,
  Moon,
  ChevronRight,
} from 'lucide-react';
import { ThemeMode, BorderMode, ColorMode, AppUser } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNewLeadModal: () => void;
  onExportData: () => void;
  onImportData: (jsonString: string) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  borderMode: BorderMode;
  setBorderMode: (mode: BorderMode) => void;
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  currentUser: AppUser | null;
  isAdmin: boolean;
  onOpenChangePasswordModal: () => void;
  onLogout: () => void;
  pendingDistributionCount?: number;
  children?: React.ReactNode;
}

interface NavTabItem {
  id: string;
  label: string;
  shortLabel: string;
  group: 'operacao' | 'gestao' | 'inteligencia';
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  badgeCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewLeadModal,
  onExportData,
  onImportData,
  theme,
  setTheme,
  borderMode,
  setBorderMode,
  colorMode,
  setColorMode,
  currentUser,
  isAdmin,
  onOpenChangePasswordModal,
  onLogout,
  pendingDistributionCount = 0,
  children,
}) => {
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemeMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const allTabs: NavTabItem[] = [
    { id: 'dashboard', label: 'Visão Geral', shortLabel: 'Dashboard', group: 'operacao', icon: LayoutDashboard },
    { id: 'kanban', label: 'Funil Kanban', shortLabel: 'Kanban', group: 'operacao', icon: Kanban },
    { id: 'leads', label: 'Tabela de Leads', shortLabel: 'Leads', group: 'operacao', icon: Users },
    { id: 'tasks', label: 'Tarefas', shortLabel: 'Tarefas', group: 'operacao', icon: CheckSquare },
    {
      id: 'distribution',
      label: 'Distribuição',
      shortLabel: 'Distribuição',
      group: 'gestao',
      icon: Shuffle,
      adminOnly: true,
      badgeCount: pendingDistributionCount,
    },
    { id: 'settings', label: 'Cadastros', shortLabel: 'Cadastros', group: 'gestao', icon: Building2, adminOnly: true },
    { id: 'reports', label: 'Relatórios', shortLabel: 'Relatórios', group: 'gestao', icon: FileText },
    { id: 'ai', label: 'Corretor IA', shortLabel: 'Corretor IA', group: 'inteligencia', icon: Sparkles },
  ];

  const tabs = allTabs.filter((t) => !t.adminOnly || isAdmin);
  const activeTabMeta = tabs.find((t) => t.id === activeTab) || tabs[0];

  const themesList: { id: ThemeMode; name: string; color: string }[] = [
    { id: 'bordo', name: 'Bordô Nobre', color: 'bg-rose-900' },
    { id: 'azul', name: 'Azul Executivo', color: 'bg-blue-700' },
    { id: 'esmeralda', name: 'Esmeralda', color: 'bg-emerald-700' },
    { id: 'dourado', name: 'Dourado Imperial', color: 'bg-amber-600' },
  ];

  const getThemeClasses = () => {
    switch (theme) {
      case 'bordo':
        return {
          activeNav: 'bg-rose-900/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200 font-semibold',
          activeIcon: 'text-rose-800 dark:text-rose-300',
          activeBar: 'bg-rose-800 dark:bg-rose-400',
          primaryBtn: 'bg-rose-900 hover:bg-rose-800 text-white',
          avatar: 'bg-rose-900 text-white',
          ring: 'focus-visible:outline-rose-800',
        };
      case 'esmeralda':
        return {
          activeNav: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200 font-semibold',
          activeIcon: 'text-emerald-700 dark:text-emerald-300',
          activeBar: 'bg-emerald-700 dark:bg-emerald-400',
          primaryBtn: 'bg-emerald-700 hover:bg-emerald-600 text-white',
          avatar: 'bg-emerald-800 text-white',
          ring: 'focus-visible:outline-emerald-700',
        };
      case 'dourado':
        return {
          activeNav: 'bg-amber-600/10 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200 font-semibold',
          activeIcon: 'text-amber-700 dark:text-amber-300',
          activeBar: 'bg-amber-600 dark:bg-amber-400',
          primaryBtn: 'bg-amber-700 hover:bg-amber-600 text-white',
          avatar: 'bg-amber-700 text-white',
          ring: 'focus-visible:outline-amber-700',
        };
      default:
        return {
          activeNav: 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200 font-semibold',
          activeIcon: 'text-blue-700 dark:text-blue-300',
          activeBar: 'bg-blue-600 dark:bg-blue-400',
          primaryBtn: 'bg-blue-700 hover:bg-blue-600 text-white',
          avatar: 'bg-blue-700 text-white',
          ring: 'focus-visible:outline-blue-600',
        };
    }
  };

  const tc = getThemeClasses();
  const formattedToday = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) onImportData(content);
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const renderGroup = (groupKey: NavTabItem['group'], heading: string) => {
    const groupTabs = tabs.filter((t) => t.group === groupKey);
    if (groupTabs.length === 0) return null;
    return (
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
          {heading}
        </p>
        <div className="space-y-0.5">
          {groupTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const hasBadge = Boolean(tab.badgeCount && tab.badgeCount > 0);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors duration-150 cursor-pointer relative whitespace-nowrap ${
                  isActive
                    ? tc.activeNav
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                } ${tc.ring}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? tc.activeIcon : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </span>
                {hasBadge && (
                  <span className="text-xs font-mono font-semibold tabular-nums px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
                    {tab.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex font-sans transition-colors duration-150">
      {/* Desktop Architectural Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white dark:bg-[#111622] border-r border-slate-200/80 dark:border-slate-800/90 sticky top-0 h-screen z-30 print:hidden">
        {/* Zone 1: Clean Brand Header */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800/90 shrink-0">
          <img
            src="/pwa-192x192.png"
            alt="Logo ImmoFlow"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            ImmoFlow
          </span>
        </div>

        {/* Zone 2: Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6" aria-label="Navegação principal">
          {renderGroup('operacao', 'Operação')}
          {renderGroup('gestao', 'Gestão & Controle')}
          {renderGroup('inteligencia', 'Inteligência')}
        </nav>

        {/* Zone 3: Workspace Utilities & User Account */}
        <div className="p-3.5 border-t border-slate-200/80 dark:border-slate-800/90 space-y-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onExportData}
              title="Exportar Backup (JSON)"
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Exportar</span>
            </button>
            <label
              title="Importar Backup (JSON)"
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Importar</span>
              <input type="file" accept=".json" className="hidden" onChange={handleImportFile} />
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <PWAInstallButton variant="navbar" />
          </div>

          {currentUser && (
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center gap-2.5 px-1">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0 ${tc.avatar}`}
                >
                  {currentUser.displayName ? currentUser.displayName.slice(0, 2).toUpperCase() : 'US'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {currentUser.displayName || currentUser.email}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isAdmin ? 'Administrador' : 'Corretor'} · {currentUser.email}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onOpenChangePasswordModal}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>Senha</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Sair</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Contextual Bar (Mobile + Desktop) */}
        <header className="bg-white/95 dark:bg-[#111622]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 sticky top-0 z-20 print:hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4">
            {/* Left Zone: Breadcrumb on Desktop / Brand on Mobile */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex lg:hidden items-center gap-2.5 shrink-0">
                <img
                  src="/pwa-192x192.png"
                  alt="Logo ImmoFlow"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                />
                <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  ImmoFlow
                </span>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-400 dark:text-slate-500 font-medium whitespace-nowrap">
                  ImmoFlow
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                  {activeTabMeta?.label}
                </span>
                <span className="text-slate-300 dark:text-slate-700 mx-1" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {formattedToday}
                </span>
              </div>
            </div>

            {/* Right Zone: Appearance Switch + Account (Mobile) + Primary CTA */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Light/Dark Quick Toggle */}
              <button
                type="button"
                onClick={() => setColorMode(colorMode === 'dark' ? 'light' : 'dark')}
                title={colorMode === 'dark' ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'}
                aria-label={colorMode === 'dark' ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'}
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {colorMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Theme & Borders Menu */}
              <div className="relative" ref={themeMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowThemeMenu(!showThemeMenu)}
                  title="Personalizar Cores e Bordas"
                  className="h-10 px-3 flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Aparência</span>
                </button>

                {showThemeMenu && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3.5 z-50 space-y-3.5 animate-in fade-in zoom-in-95 duration-150">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 px-1">
                        Paleta do Sistema
                      </p>
                      <div className="space-y-1">
                        {themesList.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setTheme(t.id);
                              setShowThemeMenu(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                              theme === t.id
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className={`w-3 h-3 rounded-full ${t.color}`} />
                              <span>{t.name}</span>
                            </span>
                            {theme === t.id && <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 px-1">
                        Contornos dos Cartões
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBorderMode('destacada')}
                          className={`py-2 px-2 rounded-lg text-xs font-medium text-center border transition-colors cursor-pointer ${
                            borderMode === 'destacada'
                              ? 'border-slate-900 dark:border-slate-200 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Destacadas
                        </button>
                        <button
                          type="button"
                          onClick={() => setBorderMode('suave')}
                          className={`py-2 px-2 rounded-lg text-xs font-medium text-center border transition-colors cursor-pointer ${
                            borderMode === 'suave'
                              ? 'border-slate-900 dark:border-slate-200 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Minimalistas
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile User Menu */}
              {currentUser && (
                <div className="relative lg:hidden" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="h-10 px-2 flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="Menu da Conta"
                  >
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-semibold text-[11px] ${tc.avatar}`}
                    >
                      {currentUser.displayName ? currentUser.displayName.slice(0, 2).toUpperCase() : 'US'}
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3 z-50 space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-2 py-1.5 border-b border-slate-200 dark:border-slate-800">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {currentUser.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {isAdmin ? 'Administrador' : 'Corretor'} · {currentUser.email}
                        </p>
                      </div>
                      <PWAInstallButton variant="navbar" />
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowUserMenu(false);
                            onExportData();
                          }}
                          className="flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Exportar</span>
                        </button>
                        <label className="flex items-center justify-center gap-1 px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Importar</span>
                          <input type="file" accept=".json" className="hidden" onChange={handleImportFile} />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenChangePasswordModal();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Alterar Minha Senha</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sair da Conta</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Action CTA */}
              <button
                type="button"
                onClick={onOpenNewLeadModal}
                className={`h-10 px-4 flex items-center gap-2 font-medium text-sm rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${tc.primaryBtn}`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Novo Lead</span>
              </button>
            </div>
          </div>

          {/* Mobile Single-Line Scrollable Tab Bar (compact height <= 44px) */}
          <div className="lg:hidden flex items-center gap-1 border-t border-slate-200/80 dark:border-slate-800/90 px-3 py-1.5 overflow-x-auto scroll-smooth">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const hasBadge = Boolean(tab.badgeCount && tab.badgeCount > 0);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? tc.activeNav
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? tc.activeIcon : 'text-slate-400'}`} />
                  <span>{tab.shortLabel}</span>
                  {hasBadge && (
                    <span className="text-[10px] font-mono font-bold tabular-nums px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                      {tab.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Content Viewport */}
        {children}
      </div>
    </div>
  );
};
