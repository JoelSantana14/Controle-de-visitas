import React, { useState } from 'react';
import {
  Search,
  Plus,
  MessageCircle,
  Edit3,
  Trash2,
  Calendar,
  DollarSign,
  RotateCcw,
} from 'lucide-react';
import {
  Lead,
  PipelineStage,
  STAGE_CONFIG,
  ORIGINS as DEFAULT_ORIGINS,
  DEVELOPMENTS as DEFAULT_DEVELOPMENTS,
  BROKERS as DEFAULT_BROKERS,
  ThemeMode,
  BorderMode,
} from '../types';
import {
  VALUE_RANGE_OPTIONS,
  VISIT_DATE_OPTIONS,
  ValueRangePreset,
  VisitDatePreset,
  matchesPropertyValueRange,
  matchesVisitDateFilter,
  formatVisitDateDisplay,
} from '../utils/leadFilters';

interface LeadsTableProps {
  leads: Lead[];
  onOpenNewLeadModal: () => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (leadId: string) => void;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: PipelineStage) => void;
  availableBrokers?: string[];
  availableDevelopments?: string[];
  availableOrigins?: string[];
  theme?: ThemeMode;
  borderMode?: BorderMode;
}

export const LeadsTable: React.FC<LeadsTableProps> = ({
  leads,
  onOpenNewLeadModal,
  onEditLead,
  onDeleteLead,
  onSelectLead,
  onUpdateStatus,
  availableBrokers = DEFAULT_BROKERS,
  availableDevelopments = DEFAULT_DEVELOPMENTS,
  availableOrigins = DEFAULT_ORIGINS,
  theme = 'bordo',
  borderMode = 'destacada',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterBroker, setFilterBroker] = useState<string>('all');
  const [filterDevelopment, setFilterDevelopment] = useState<string>('all');
  const [filterOrigin, setFilterOrigin] = useState<string>('all');
  const [valuePreset, setValuePreset] = useState<ValueRangePreset>('all');
  const [minPropertyValue, setMinPropertyValue] = useState<string>('');
  const [maxPropertyValue, setMaxPropertyValue] = useState<string>('');
  const [visitPreset, setVisitPreset] = useState<VisitDatePreset>('all');
  const [visitFromDate, setVisitFromDate] = useState<string>('');
  const [visitToDate, setVisitToDate] = useState<string>('');

  const hasAnyFilter =
    searchTerm.trim() !== '' ||
    filterStatus !== 'all' ||
    filterBroker !== 'all' ||
    filterDevelopment !== 'all' ||
    filterOrigin !== 'all' ||
    valuePreset !== 'all' ||
    visitPreset !== 'all';

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterBroker('all');
    setFilterDevelopment('all');
    setFilterOrigin('all');
    setValuePreset('all');
    setMinPropertyValue('');
    setMaxPropertyValue('');
    setVisitPreset('all');
    setVisitFromDate('');
    setVisitToDate('');
  };

  const filteredLeads = leads.filter((lead) => {
    const queryLower = searchTerm.toLowerCase();
    const matchesSearch =
      lead.clientName.toLowerCase().includes(queryLower) ||
      lead.clientPhone.toLowerCase().includes(queryLower) ||
      (lead.clientEmail || '').toLowerCase().includes(queryLower) ||
      (lead.propertyUnit || '').toLowerCase().includes(queryLower);

    const matchesStatus = filterStatus === 'all' || lead.status === filterStatus;
    const matchesBroker = filterBroker === 'all' || lead.brokerName === filterBroker;
    const matchesDev = filterDevelopment === 'all' || lead.development === filterDevelopment;
    const matchesOrigin = filterOrigin === 'all' || lead.origin === filterOrigin;
    const matchesValue = matchesPropertyValueRange(
      lead.propertyValue,
      valuePreset,
      minPropertyValue,
      maxPropertyValue
    );
    const matchesVisit = matchesVisitDateFilter(
      lead.visitDate,
      visitPreset,
      visitFromDate,
      visitToDate
    );

    return (
      matchesSearch &&
      matchesStatus &&
      matchesBroker &&
      matchesDev &&
      matchesOrigin &&
      matchesValue &&
      matchesVisit
    );
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const openWhatsApp = (phone: string, clientName: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const message = encodeURIComponent(
      `Olá ${clientName}, tudo bem? Entrando em contato referente ao seu atendimento no plantão...`
    );
    const link = document.createElement('a');
    link.href = `https://wa.me/55${cleanPhone}?text=${message}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const borderClass =
    borderMode === 'destacada'
      ? 'border border-slate-300/90 dark:border-slate-700/80 shadow-xs'
      : 'border border-slate-200/80 dark:border-slate-800/90';

  const primaryBtnClass =
    theme === 'bordo'
      ? 'bg-rose-900 hover:bg-rose-800 text-white'
      : theme === 'esmeralda'
        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
        : theme === 'dourado'
          ? 'bg-amber-700 hover:bg-amber-600 text-white'
          : 'bg-blue-700 hover:bg-blue-600 text-white';

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header & Controls */}
      <div className={`bg-white dark:bg-[#111622] ${borderClass} rounded-2xl p-6 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Tabela Completa de Leads & Clientes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Filtre por corretor, empreendimento, origem, faixa de valor, data de visita ou estágio.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpar filtros</span>
              </button>
            )}
            <button
              onClick={onOpenNewLeadModal}
              className={`flex items-center gap-2 px-4 py-2 font-medium text-sm rounded-lg shadow-sm transition-all cursor-pointer ${primaryBtnClass}`}
            >
              <Plus className="w-4 h-4" />
              <span>Novo Atendimento</span>
            </button>
          </div>
        </div>

        {/* Primary Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente, tel, unidade..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              <option value="all">Todos os Status</option>
              {Object.entries(STAGE_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filterBroker}
              onChange={(e) => setFilterBroker(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              <option value="all">Todos os Corretores ({availableBrokers.length})</option>
              {availableBrokers.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filterDevelopment}
              onChange={(e) => setFilterDevelopment(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              <option value="all">Todos Empreendimentos ({availableDevelopments.length})</option>
              {availableDevelopments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filterOrigin}
              onChange={(e) => setFilterOrigin(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              <option value="all">Todas as Origens ({availableOrigins.length})</option>
              {availableOrigins.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Property Value Range & Visit Date Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Faixa de Valor do Imóvel</span>
            </label>
            <select
              aria-label="Faixa de Valor do Imóvel"
              value={valuePreset}
              onChange={(e) => setValuePreset(e.target.value as ValueRangePreset)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              {VALUE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {valuePreset === 'custom' && (
            <div className="grid grid-cols-2 gap-2 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Valor Mín. (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={minPropertyValue}
                  onChange={(e) => setMinPropertyValue(e.target.value)}
                  placeholder="Ex: 300000"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Valor Máx. (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={maxPropertyValue}
                  onChange={(e) => setMaxPropertyValue(e.target.value)}
                  placeholder="Ex: 900000"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Data de Visita</span>
            </label>
            <select
              aria-label="Data de Visita"
              value={visitPreset}
              onChange={(e) => setVisitPreset(e.target.value as VisitDatePreset)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              {VISIT_DATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {visitPreset === 'custom' && (
            <div className="grid grid-cols-2 gap-2 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Visita De
                </label>
                <input
                  type="date"
                  value={visitFromDate}
                  onChange={(e) => setVisitFromDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Visita Até
                </label>
                <input
                  type="date"
                  value={visitToDate}
                  onChange={(e) => setVisitToDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span>
            Exibindo <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{filteredLeads.length}</strong> de{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{leads.length}</strong> leads
          </span>
          <span>
            VGV Filtrado:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(filteredLeads.reduce((acc, l) => acc + (l.propertyValue || 0), 0))}
            </strong>
          </span>
        </div>
      </div>

      {/* Leads Table Card */}
      <div className={`bg-white dark:bg-[#111622] ${borderClass} rounded-2xl overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Cliente / Contato</th>
                <th className="py-3 px-4">Empreendimento</th>
                <th className="py-3 px-4">Origem</th>
                <th className="py-3 px-4">Corretor</th>
                <th className="py-3 px-4">Visita</th>
                <th className="py-3 px-4">Status / Estágio</th>
                <th className="py-3 px-4 text-right">Valor (VGV)</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    Nenhum lead encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const stage = STAGE_CONFIG[lead.status];
                  const visitLabel = formatVisitDateDisplay(lead.visitDate);
                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div
                          onClick={() => onSelectLead(lead)}
                          className="font-semibold text-slate-900 dark:text-white cursor-pointer hover:text-rose-800 dark:hover:text-rose-400"
                        >
                          {lead.clientName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                          <span>{lead.clientPhone}</span>
                          {lead.clientEmail && <span className="font-sans">· {lead.clientEmail}</span>}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{lead.development}</div>
                        <div className="text-xs text-slate-500">{lead.propertyUnit || 'Unid. não definida'}</div>
                      </td>

                      <td className="py-3 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {lead.origin}
                      </td>

                      <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {lead.brokerName}
                      </td>

                      <td className="py-3 px-4 text-xs font-mono tabular-nums">
                        {visitLabel ? (
                          <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 font-medium">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            {visitLabel}
                          </span>
                        ) : (
                          <span className="font-sans text-slate-400">Não agendada</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <select
                          value={lead.status}
                          onChange={(e) => onUpdateStatus(lead.id, e.target.value as PipelineStage)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${stage.bg} ${stage.color} border ${stage.border} focus:outline-none cursor-pointer`}
                        >
                          {Object.entries(STAGE_CONFIG).map(([sKey, sConf]) => (
                            <option key={sKey} value={sKey}>
                              {sConf.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatCurrency(lead.propertyValue)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openWhatsApp(lead.clientPhone, lead.clientName)}
                            title="Abrir WhatsApp"
                            className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onEditLead(lead)}
                            title="Editar Lead"
                            className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteLead(lead.id)}
                            title="Excluir Lead"
                            className="p-1.5 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
