import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { KanbanBoard } from './components/KanbanBoard';
import { LeadsTable } from './components/LeadsTable';
import { BrokersPropertiesView } from './components/BrokersPropertiesView';
import { ReportsView } from './components/ReportsView';
import { AiAdvisor } from './components/AiAdvisor';
import { TaskManager } from './components/TaskManager';
import { LeadModal } from './components/LeadModal';
import { LeadDistributionView } from './components/LeadDistributionView';
import { useDebouncedLocalStorage } from './hooks/useDebouncedLocalStorage';
import { storageService } from './services/storageService';
import { firestoreService, seedInitialDataIfNeeded } from './services/firestoreService';
import {
  Lead,
  PipelineStage,
  BrokerItem,
  DevelopmentItem,
  OriginItem,
  TeamItem,
  PartnerAgencyItem,
  TaskItem,
  ThemeMode,
  BorderMode,
  ColorMode,
  DistributionRule,
  DistributionSettings,
  DistributionLog,
  INITIAL_DISTRIBUTION_SETTINGS,
} from './types';
import { distributeLead, createDistributionLog } from './services/distributionEngine';
import { X, Phone, Mail, Building, DollarSign, AlertTriangle } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { LoginPage } from './components/LoginPage';
import { ChangePasswordModal } from './components/ChangePasswordModal';

export default function App() {
  const { currentUser, firebaseUser, isAdmin, loading: authLoading, logout } = useAuth();
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState<boolean>(false);

  // Store only authenticated cloud-fetched CRM data in memory (never seed unauthenticated local PII)
  const [leads, setLeads] = useState<Lead[]>([]);
  const [brokers, setBrokers] = useState<BrokerItem[]>([]);
  const [developments, setDevelopments] = useState<DevelopmentItem[]>([]);
  const [origins, setOrigins] = useState<OriginItem[]>([]);
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [partnerAgencies, setPartnerAgencies] = useState<PartnerAgencyItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [distributionRules, setDistributionRules] = useState<DistributionRule[]>([]);
  const [distributionSettings, setDistributionSettings] = useState<DistributionSettings>(INITIAL_DISTRIBUTION_SETTINGS);
  const [distributionLogs, setDistributionLogs] = useState<DistributionLog[]>([]);

  // Non-sensitive UI theme preferences
  const [theme, setTheme] = useState<ThemeMode>(() => storageService.getTheme());
  const [borderMode, setBorderMode] = useState<BorderMode>(() => storageService.getBorderMode());
  const [colorMode, setColorMode] = useState<ColorMode>(() => storageService.getColorMode());
  useDebouncedLocalStorage('immoflow_theme', theme, 100);
  useDebouncedLocalStorage('immoflow_border_mode', borderMode, 100);
  useDebouncedLocalStorage('immoflow_color_mode', colorMode, 100);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', colorMode === 'dark');
  }, [colorMode]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [leadToEdit, setLeadToEdit] = useState<Lead | null>(null);
  const [selectedLeadDetails, setSelectedLeadDetails] = useState<Lead | null>(null);
  const [leadToDeleteId, setLeadToDeleteId] = useState<string | null>(null);

  const userBrokerName = currentUser?.brokerName || currentUser?.displayName || '';

  // Real-time Firestore sync gated strictly on verified Firebase Authentication
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !currentUser) {
      setLeads([]);
      setBrokers([]);
      setDevelopments([]);
      setOrigins([]);
      setTeams([]);
      setPartnerAgencies([]);
      setTasks([]);
      setDistributionRules([]);
      setDistributionLogs([]);
      return;
    }

    let isMounted = true;
    const unsubs: (() => void)[] = [];

    const startSubscriptions = () => {
      if (!isMounted) return;

      unsubs.push(
        firestoreService.subscribeLeads(isAdmin, userBrokerName, (data) => {
          setLeads(data);
        })
      );
      unsubs.push(
        firestoreService.subscribeBrokers(isAdmin, userBrokerName, (data) => {
          setBrokers(data);
        })
      );
      unsubs.push(
        firestoreService.subscribeDevelopments((data) => {
          setDevelopments(data);
        })
      );
      unsubs.push(
        firestoreService.subscribeOrigins((data) => {
          setOrigins(data);
        })
      );
      unsubs.push(
        firestoreService.subscribeTeams((data) => {
          setTeams(data);
        })
      );
      unsubs.push(
        firestoreService.subscribeTasks(isAdmin, userBrokerName, (data) => {
          setTasks(data);
        })
      );

      if (isAdmin) {
        unsubs.push(
          firestoreService.subscribePartnerAgencies((data) => {
            setPartnerAgencies(data);
          })
        );
        unsubs.push(
          firestoreService.subscribeDistributionRules((data) => {
            setDistributionRules(data);
          })
        );
        unsubs.push(
          firestoreService.subscribeDistributionSettings((data) => {
            setDistributionSettings(data);
          })
        );
        unsubs.push(
          firestoreService.subscribeDistributionLogs((data) => {
            setDistributionLogs(data);
          })
        );
      }
    };

    if (isAdmin) {
      seedInitialDataIfNeeded(true)
        .catch((err) => console.warn('Could not seed initial data:', err))
        .finally(startSubscriptions);
    } else {
      startSubscriptions();
    }

    return () => {
      isMounted = false;
      unsubs.forEach((unsub) => {
        try {
          unsub();
        } catch {
          /* ignore */
        }
      });
    };
  }, [firebaseUser, currentUser?.uid, isAdmin, userBrokerName]);

  // Tab guard: non-admin cannot view settings/cadastros or distribution tab
  useEffect(() => {
    if (!isAdmin && (activeTab === 'settings' || activeTab === 'distribution')) {
      setActiveTab('dashboard');
    }
  }, [isAdmin, activeTab]);

  // Mandatory password change or periodic password expiry check
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.mustChangePassword) {
      setIsChangePasswordModalOpen(true);
      return;
    }
    const expiryDays = currentUser.passwordExpiryDays ?? 90;
    if (expiryDays > 0 && currentUser.lastPasswordChange) {
      const lastChangedMs = Date.parse(currentUser.lastPasswordChange);
      if (!Number.isNaN(lastChangedMs)) {
        const diffDays = (Date.now() - lastChangedMs) / (1000 * 60 * 60 * 24);
        if (diffDays >= expiryDays) {
          setIsChangePasswordModalOpen(true);
        }
      }
    }
  }, [currentUser?.uid, currentUser?.mustChangePassword, currentUser?.passwordExpiryDays, currentUser?.lastPasswordChange]);

  const pendingDistributionCount = isAdmin
    ? leads.filter(
        (l) =>
          l.distributionStatus === 'pendente_distribuicao' ||
          !l.brokerName ||
          l.brokerName.toLowerCase().includes('triagem') ||
          l.brokerName.toLowerCase().includes('pendente') ||
          l.brokerName.toLowerCase().includes('não atribuído')
      ).length
    : 0;

  // Defense-in-depth UI filter matching server-side Firestore rules
  const visibleLeads = isAdmin
    ? leads
    : leads.filter((l) => Boolean(l && l.brokerName === userBrokerName));

  const visibleTasks = isAdmin
    ? tasks
    : tasks.filter((t) => Boolean(t && t.assignedTo === userBrokerName));

  const brokerNames = brokers.filter((b) => b.active).map((b) => b.name);
  const availableBrokersForForms = isAdmin ? brokerNames : [userBrokerName || 'Corretor'];
  const devNames = developments.map((d) => d.name);
  const originNames = origins.filter((o) => o.active).map((o) => o.name);

  const handleSaveLead = async (leadData: Partial<Lead>) => {
    const defaultDev = devNames[0] || 'Empreendimento Principal';
    const defaultOrigin = originNames[0] || 'Plantão';

    if (leadToEdit) {
      const targetLead = leads.find((l) => l.id === leadToEdit.id);
      if (!targetLead) return;

      const updated: Lead = {
        ...targetLead,
        ...leadData,
        brokerName: isAdmin ? (leadData.brokerName || targetLead.brokerName) : targetLead.brokerName,
        updatedAt: new Date().toISOString(),
        history: [
          ...targetLead.history,
          {
            id: `h-${Date.now()}`,
            date: new Date().toLocaleString('pt-BR'),
            action: `Lead atualizado (Status: ${leadData.status || targetLead.status})`,
            user: isAdmin ? (leadData.brokerName || targetLead.brokerName) : userBrokerName,
          },
        ],
      };

      try {
        await firestoreService.saveLead(updated);
        showToast('☁️ Lead atualizado no Firestore!');
      } catch {
        showToast('❌ Sem permissão para alterar este lead.');
      }
    } else {
      let targetBrokerName = userBrokerName;
      let distStatus: 'distribuido' | 'pendente_distribuicao' = 'distribuido';
      let distMode: 'automatico' | 'manual' | 'direto' = 'direto';
      let distRuleName = '';
      const isAutoRequested =
        leadData.brokerName?.includes('Roleta') ||
        (!leadData.brokerName && distributionSettings.autoDistributionEnabled);
      const isTriageRequested =
        leadData.brokerName?.includes('Triagem') ||
        leadData.brokerName?.includes('Pendente');

      if (isAdmin && isAutoRequested) {
        const res = distributeLead(leadData, brokers, distributionRules, distributionSettings);
        if (res.success && res.assignedBroker) {
          targetBrokerName = res.assignedBroker.name;
          distStatus = 'distribuido';
          distMode = 'automatico';
          distRuleName = res.ruleName;

          const nowIso = new Date().toISOString();
          const upBroker = {
            ...res.assignedBroker,
            leadsReceivedToday: (res.assignedBroker.leadsReceivedToday || 0) + 1,
            lastAssignedAt: nowIso,
          };
          await firestoreService.saveBroker(upBroker);

          const dummyLeadForLog = {
            id: `lead-${Date.now()}`,
            clientName: leadData.clientName || 'Lead',
            clientPhone: leadData.clientPhone || '',
            development: leadData.development || defaultDev,
            origin: leadData.origin || defaultOrigin,
          } as Lead;
          const log = createDistributionLog(
            dummyLeadForLog,
            res.assignedBroker,
            'automatico',
            res.ruleName,
            res.ruleApplied?.id
          );
          await firestoreService.saveDistributionLog(log);
          showToast(`⚡ Lead distribuído automaticamente para ${targetBrokerName}!`);
        } else {
          targetBrokerName = 'Mesa de Triagem';
          distStatus = 'pendente_distribuicao';
          distMode = 'manual';
          showToast('📥 Lead adicionado à Mesa de Triagem (sem plantonista disponível)');
        }
      } else if (isAdmin && isTriageRequested) {
        targetBrokerName = 'Mesa de Triagem';
        distStatus = 'pendente_distribuicao';
        distMode = 'manual';
        showToast('📥 Lead salvo na Mesa de Triagem!');
      } else if (isAdmin) {
        targetBrokerName = leadData.brokerName || brokerNames[0] || 'Corretor Geral';
        distStatus = 'distribuido';
        distMode = 'direto';
      }

      const newLead: Lead = {
        id: `lead-${Date.now()}`,
        clientName: leadData.clientName || '',
        clientPhone: leadData.clientPhone || '',
        clientEmail: leadData.clientEmail || '',
        brokerName: targetBrokerName,
        development: leadData.development || defaultDev,
        origin: leadData.origin || defaultOrigin,
        status: leadData.status || 'lead',
        propertyUnit: leadData.propertyUnit || '',
        propertyValue: leadData.propertyValue || 450000,
        commissionRate: leadData.commissionRate || 5,
        visitDate: leadData.visitDate || '',
        notes: leadData.notes || '',
        pastaStatus: leadData.pastaStatus || 'incompleta',
        creditStatus: leadData.creditStatus || 'em_atendimento',
        rejectionReason: leadData.rejectionReason,
        rejectionDetails: leadData.rejectionDetails,
        nextAction: leadData.nextAction || '',
        distributionStatus: distStatus,
        distributionMode: distMode,
        distributionRuleName: distRuleName,
        distributedAt: new Date().toISOString(),
        attendanceRecords: leadData.attendanceRecords || [
          {
            id: `att-${Date.now()}`,
            date: new Date().toLocaleString('pt-BR'),
            contactType: 'whatsapp',
            summary:
              distStatus === 'pendente_distribuicao'
                ? 'Lead colocado na Mesa de Triagem.'
                : 'Lead cadastrado no sistema.',
            nextAction: leadData.nextAction || 'Fazer primeiro contato',
            userName: targetBrokerName,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: leadData.documents || [
          { id: 'doc-1', name: 'RG / CPF', status: 'pendente' },
          { id: 'doc-2', name: 'Comprovante de Renda', status: 'pendente' },
          { id: 'doc-3', name: 'Imposto de Renda', status: 'pendente' },
        ],
        history: [
          {
            id: `h-${Date.now()}`,
            date: new Date().toLocaleString('pt-BR'),
            action:
              distStatus === 'pendente_distribuicao'
                ? `Lead registrado na Mesa de Triagem (Origem: ${leadData.origin || defaultOrigin})`
                : `Lead criado e atribuído para ${targetBrokerName} (Origem: ${leadData.origin || defaultOrigin})`,
            user: targetBrokerName,
          },
        ],
      };

      try {
        await firestoreService.saveLead(newLead);
        showToast('☁️ Novo lead salvo no Firestore!');
      } catch {
        showToast('❌ Erro ao salvar lead no Firestore.');
      }
    }
    setLeadToEdit(null);
  };

  const handleUpdateStatus = async (leadId: string, newStatus: PipelineStage) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) return;

    const upLead: Lead = {
      ...targetLead,
      status: newStatus,
      updatedAt: new Date().toISOString(),
      history: [
        ...targetLead.history,
        {
          id: `h-${Date.now()}`,
          date: new Date().toLocaleString('pt-BR'),
          action: `Status alterado para: ${newStatus}`,
          user: userBrokerName || targetLead.brokerName,
        },
      ],
    };
    try {
      await firestoreService.saveLead(upLead);
      showToast('☁️ Status sincronizado em nuvem!');
    } catch {
      showToast('❌ Não foi possível atualizar este status (verifique permissões).');
    }
  };

  const confirmDeleteLead = async () => {
    if (!isAdmin) {
      setLeadToDeleteId(null);
      showToast('❌ Apenas administradores podem excluir leads.');
      return;
    }
    if (leadToDeleteId) {
      try {
        await firestoreService.deleteLead(leadToDeleteId);
        setLeadToDeleteId(null);
        showToast('🗑️ Lead removido do Firestore.');
      } catch {
        showToast('❌ Erro ao excluir lead.');
      }
    }
  };

  const handleExportData = () => {
    const backup = {
      leads: visibleLeads,
      brokers,
      developments,
      origins,
      teams,
      partnerAgencies,
      tasks: visibleTasks,
      exportedAt: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(backup, null, 2);
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(jsonStr);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `immoflow_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('💾 Backup exportado com sucesso!');
  };

  const handleImportData = async (jsonString: string) => {
    if (!isAdmin) {
      showToast('❌ Apenas administradores podem importar backups.');
      return;
    }
    try {
      const data = JSON.parse(jsonString);
      if (Array.isArray(data.leads)) {
        for (const l of data.leads) {
          if (l?.id) await firestoreService.saveLead(l);
        }
      }
      if (Array.isArray(data.brokers)) {
        for (const b of data.brokers) {
          if (b?.id) await firestoreService.saveBroker(b);
        }
      }
      if (Array.isArray(data.developments)) {
        for (const d of data.developments) {
          if (d?.id) await firestoreService.saveDevelopment(d);
        }
      }
      if (Array.isArray(data.origins)) {
        for (const o of data.origins) {
          if (o?.id) await firestoreService.saveOrigin(o);
        }
      }
      if (Array.isArray(data.teams)) {
        for (const t of data.teams) {
          if (t?.id) await firestoreService.saveTeam(t);
        }
      }
      if (Array.isArray(data.partnerAgencies)) {
        for (const pa of data.partnerAgencies) {
          if (pa?.id) await firestoreService.savePartnerAgency(pa);
        }
      }
      if (Array.isArray(data.tasks)) {
        for (const task of data.tasks) {
          if (task?.id) await firestoreService.saveTask(task);
        }
      }
      showToast('📥 Backup importado para o Firestore com sucesso!');
    } catch {
      showToast('❌ Erro ao importar backup. Verifique o arquivo JSON.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B0F17] flex flex-col items-center justify-center text-slate-900 dark:text-white p-4">
        <div className="w-9 h-9 border-2 border-rose-900/25 border-t-rose-800 dark:border-rose-400/25 dark:border-t-rose-400 rounded-full animate-spin mb-4" />
        <p className="font-display text-sm font-semibold">Carregando ImmoFlow</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Verificando autenticação em nuvem</p>
      </div>
    );
  }

  if (!currentUser || !firebaseUser?.emailVerified) {
    return <LoginPage theme={theme} />;
  }

  return (
    <>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewLeadModal={() => {
          setLeadToEdit(null);
          setIsModalOpen(true);
        }}
        onExportData={handleExportData}
        onImportData={handleImportData}
        theme={theme}
        setTheme={setTheme}
        borderMode={borderMode}
        setBorderMode={setBorderMode}
        colorMode={colorMode}
        setColorMode={setColorMode}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onOpenChangePasswordModal={() => setIsChangePasswordModalOpen(true)}
        onLogout={logout}
        pendingDistributionCount={pendingDistributionCount}
      >
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {activeTab === 'dashboard' && (
          <Dashboard
            leads={visibleLeads}
            onSelectLead={(lead) => setSelectedLeadDetails(lead)}
            onNavigateTab={(tab) => setActiveTab(tab)}
            brokers={brokers}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'kanban' && (
          <KanbanBoard
            leads={visibleLeads}
            onUpdateStatus={handleUpdateStatus}
            onEditLead={(lead) => {
              setLeadToEdit(lead);
              setIsModalOpen(true);
            }}
            onDeleteLead={(id) => {
              if (!isAdmin) {
                showToast('❌ Apenas administradores podem excluir leads.');
                return;
              }
              setLeadToDeleteId(id);
            }}
            onSelectLead={(lead) => setSelectedLeadDetails(lead)}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsTable
            leads={visibleLeads}
            onOpenNewLeadModal={() => {
              setLeadToEdit(null);
              setIsModalOpen(true);
            }}
            onEditLead={(lead) => {
              setLeadToEdit(lead);
              setIsModalOpen(true);
            }}
            onDeleteLead={(id) => {
              if (!isAdmin) {
                showToast('❌ Apenas administradores podem excluir leads.');
                return;
              }
              setLeadToDeleteId(id);
            }}
            onSelectLead={(lead) => setSelectedLeadDetails(lead)}
            onUpdateStatus={handleUpdateStatus}
            availableBrokers={availableBrokersForForms}
            availableDevelopments={devNames}
            availableOrigins={originNames}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'settings' && isAdmin && (
          <BrokersPropertiesView
            brokers={brokers}
            setBrokers={(action) => {
              const next = typeof action === 'function' ? action(brokers) : action;
              setBrokers(next);
              const nextIds = new Set(next.map((b) => b.id));
              brokers.filter((b) => !nextIds.has(b.id)).forEach((b) => firestoreService.deleteBroker(b.id));
              next.forEach((b) => firestoreService.saveBroker(b));
              showToast('☁️ Corretores atualizados no Firestore!');
            }}
            developments={developments}
            setDevelopments={(action) => {
              const next = typeof action === 'function' ? action(developments) : action;
              setDevelopments(next);
              const nextIds = new Set(next.map((d) => d.id));
              developments.filter((d) => !nextIds.has(d.id)).forEach((d) => firestoreService.deleteDevelopment(d.id));
              next.forEach((d) => firestoreService.saveDevelopment(d));
              showToast('☁️ Empreendimentos atualizados no Firestore!');
            }}
            origins={origins}
            setOrigins={(action) => {
              const next = typeof action === 'function' ? action(origins) : action;
              setOrigins(next);
              const nextIds = new Set(next.map((o) => o.id));
              origins.filter((o) => !nextIds.has(o.id)).forEach((o) => firestoreService.deleteOrigin(o.id));
              next.forEach((o) => firestoreService.saveOrigin(o));
              showToast('☁️ Canais de origem atualizados!');
            }}
            teams={teams}
            setTeams={(action) => {
              const next = typeof action === 'function' ? action(teams) : action;
              setTeams(next);
              const nextIds = new Set(next.map((t) => t.id));
              teams.filter((t) => !nextIds.has(t.id)).forEach((t) => firestoreService.deleteTeam(t.id));
              next.forEach((t) => firestoreService.saveTeam(t));
              showToast('☁️ Equipes da House atualizadas em nuvem!');
            }}
            partnerAgencies={partnerAgencies}
            setPartnerAgencies={(action) => {
              const next = typeof action === 'function' ? action(partnerAgencies) : action;
              setPartnerAgencies(next);
              const nextIds = new Set(next.map((pa) => pa.id));
              partnerAgencies.filter((pa) => !nextIds.has(pa.id)).forEach((pa) => firestoreService.deletePartnerAgency(pa.id));
              next.forEach((pa) => firestoreService.savePartnerAgency(pa));
              showToast('☁️ Imobiliárias parceiras atualizadas em nuvem!');
            }}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'tasks' && (
          <TaskManager
            tasks={visibleTasks}
            setTasks={(action) => {
              const next = typeof action === 'function' ? action(tasks) : action;
              setTasks(next);
              const nextIds = new Set(next.map((t) => t.id));
              tasks.filter((t) => !nextIds.has(t.id)).forEach((t) => firestoreService.deleteTask(t.id));
              next.forEach((t) => firestoreService.saveTask(t));
              showToast('☁️ Tarefas sincronizadas com o Firestore!');
            }}
            availableBrokers={availableBrokersForForms}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            leads={visibleLeads}
            availableBrokers={availableBrokersForForms}
            availableDevelopments={devNames}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'distribution' && isAdmin && (
          <LeadDistributionView
            leads={leads}
            onUpdateLead={(upLead) => {
              setLeads((prev) => prev.map((l) => (l.id === upLead.id ? upLead : l)));
              firestoreService.saveLead(upLead);
            }}
            brokers={brokers}
            onUpdateBrokers={(upBrokers) => {
              setBrokers(upBrokers);
              upBrokers.forEach((b) => firestoreService.saveBroker(b));
            }}
            developments={developments}
            origins={origins}
            distributionRules={distributionRules}
            onUpdateRules={(upRules) => {
              setDistributionRules(upRules);
              const nextIds = new Set(upRules.map((r) => r.id));
              distributionRules.filter((r) => !nextIds.has(r.id)).forEach((r) => firestoreService.deleteDistributionRule(r.id));
              upRules.forEach((r) => firestoreService.saveDistributionRule(r));
            }}
            distributionSettings={distributionSettings}
            onUpdateSettings={(upSettings) => {
              setDistributionSettings(upSettings);
              firestoreService.saveDistributionSettings(upSettings);
            }}
            distributionLogs={distributionLogs}
            onAddLog={(log) => {
              setDistributionLogs((prev) => [log, ...prev]);
              firestoreService.saveDistributionLog(log);
            }}
            onOpenNewLeadModal={() => {
              setLeadToEdit(null);
              setIsModalOpen(true);
            }}
            onSelectLeadDetails={(lead) => setSelectedLeadDetails(lead)}
            theme={theme}
            borderMode={borderMode}
          />
        )}

        {activeTab === 'ai' && (
          <AiAdvisor leads={visibleLeads} theme={theme} borderMode={borderMode} />
        )}
        </main>
      </Navbar>

      <ChangePasswordModal
        isOpen={isChangePasswordModalOpen}
        onClose={() => setIsChangePasswordModalOpen(false)}
        theme={theme}
      />

      <LeadModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setLeadToEdit(null);
        }}
        onSave={handleSaveLead}
        leadToEdit={leadToEdit}
        availableBrokers={availableBrokersForForms}
        availableDevelopments={devNames}
        availableOrigins={originNames}
        theme={theme}
        borderMode={borderMode}
        isAdmin={isAdmin}
      />

      {leadToDeleteId && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border-2 border-rose-400 dark:border-rose-900/80 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Excluir Atendimento
                </h3>
                <p className="text-xs text-slate-500">
                  Tem certeza que deseja remover este lead e todo seu histórico de atendimento?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLeadToDeleteId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteLead}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg shadow-sm cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedLeadDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Detalhes do Atendimento
                </h3>
                <p className="text-xs text-slate-500">Histórico completo e documentação</p>
              </div>
              <button
                onClick={() => setSelectedLeadDetails(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl p-4">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {selectedLeadDetails.clientName}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />{' '}
                    {selectedLeadDetails.clientPhone}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />{' '}
                    {selectedLeadDetails.clientEmail || 'Não informado'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />{' '}
                    {selectedLeadDetails.development} ({selectedLeadDetails.propertyUnit || 'Unid. pendente'})
                  </div>
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />{' '}
                    <span className="font-mono tabular-nums">
                      R$ {selectedLeadDetails.propertyValue?.toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h5 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Checklist de Documentos (Pastas)
                </h5>
                <div className="space-y-2">
                  {selectedLeadDetails.documents?.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-xs"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">{doc.name}</span>
                      <span
                        className={`text-xs font-semibold ${
                          doc.status === 'aprovado'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : doc.status === 'enviado'
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h5 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Histórico de Ações
                </h5>
                <div className="space-y-2">
                  {selectedLeadDetails.history?.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex justify-between text-slate-500">
                        <span className="font-mono tabular-nums">{h.date}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{h.user}</span>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 font-medium">{h.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
              <button
                onClick={() => setSelectedLeadDetails(null)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 dark:bg-slate-800 text-white px-5 py-3 rounded-xl shadow-xl border border-slate-700 text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-200 flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
