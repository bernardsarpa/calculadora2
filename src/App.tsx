import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calculator, 
  Car, 
  Clock, 
  DollarSign, 
  FileText, 
  Settings, 
  TrendingUp, 
  Briefcase,
  MapPin,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle,
  XCircle,
  History,
  Trash2,
  Loader2
} from 'lucide-react';

type HistoryItem = {
  id: string;
  date: string;
  status: 'accepted' | 'rejected';
  revenueHoras: number;
  idaCobrada: number;
  voltaCobrada: number;
  diarias: number;
  totalRevenue: number;
  netProfit: number;
  demandaCodigo?: string;
  demandaDescricao?: string;
  demandaData?: string;
};

export default function App() {
  const [rates, setRates] = useState({
    consultoria: 75,
    instrutoria: 100,
    reembolsoKm: 1.20,
    diaria: 200,
    gasolina: 6.00,
    consumo: 11.0
  });

  const [hours, setHours] = useState({
    consultoriaOnline: 0,
    instrutoriaOnline: 0,
    consultoriaPresencial: 0,
    instrutoriaPresencial: 0,
    elaboracaoMaterial: 0,
  });

  const [travel, setTravel] = useState({
    idaCobrada: 0,
    voltaCobrada: 0,
    idaReal: 0,
    voltaReal: 0,
    pedagioIda: 0,
    pedagioVolta: 0,
    diarias: 0,
  });

  const [showSettings, setShowSettings] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState(() => localStorage.getItem('sebrae_webhook_url') || '');
  
  const [demandaInfo, setDemandaInfo] = useState({
    codigo: '',
    descricao: '',
    data: ''
  });

  useEffect(() => {
    localStorage.setItem('sebrae_webhook_url', webhookUrl);
  }, [webhookUrl]);

  const handleAcceptClick = () => {
    setShowAcceptModal(true);
  };

  const confirmAccept = async () => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      status: 'accepted',
      revenueHoras: calculations.revenueHoras,
      idaCobrada: travel.idaCobrada,
      voltaCobrada: travel.voltaCobrada,
      diarias: travel.diarias,
      totalRevenue: calculations.totalRevenue,
      netProfit: calculations.netProfit,
      demandaCodigo: demandaInfo.codigo,
      demandaDescricao: demandaInfo.descricao,
      demandaData: demandaInfo.data
    };

    if (webhookUrl) {
      setIsSubmitting(true);
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: JSON.stringify(newItem)
        });
      } catch (error) {
        console.error("Erro ao enviar para o Sheets:", error);
        alert("Erro ao salvar na planilha. A demanda foi salva apenas localmente.");
      } finally {
        setIsSubmitting(false);
      }
    }

    setHistory([newItem, ...history]);
    setShowAcceptModal(false);
    setDemandaInfo({ codigo: '', descricao: '', data: '' });
    resetForm();
  };

  const handleReject = () => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      status: 'rejected',
      revenueHoras: calculations.revenueHoras,
      idaCobrada: travel.idaCobrada,
      voltaCobrada: travel.voltaCobrada,
      diarias: travel.diarias,
      totalRevenue: calculations.totalRevenue,
      netProfit: calculations.netProfit,
    };
    setHistory([newItem, ...history]);
    resetForm();
  };

  const resetForm = () => {
    setHours({
      consultoriaOnline: 0,
      instrutoriaOnline: 0,
      consultoriaPresencial: 0,
      instrutoriaPresencial: 0,
      elaboracaoMaterial: 0,
    });
    setTravel({
      idaCobrada: 0,
      voltaCobrada: 0,
      idaReal: 0,
      voltaReal: 0,
      pedagioIda: 0,
      pedagioVolta: 0,
      diarias: 0,
    });
  };

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setRates(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setHours(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleTravelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTravel(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  // Calculations
  const calculations = useMemo(() => {
    const revenueConsultoria = (hours.consultoriaOnline + hours.consultoriaPresencial + hours.elaboracaoMaterial) * rates.consultoria;
    const revenueInstrutoria = (hours.instrutoriaOnline + hours.instrutoriaPresencial) * rates.instrutoria;
    const revenueHoras = revenueConsultoria + revenueInstrutoria;
    
    const revenueDeslocamento = (travel.idaCobrada + travel.voltaCobrada) * rates.reembolsoKm;
    const revenueDiarias = travel.diarias * rates.diaria;
    
    const totalRevenue = revenueHoras + revenueDeslocamento + revenueDiarias;
    
    const costGasolina = ((travel.idaReal + travel.voltaReal) / rates.consumo) * rates.gasolina;
    const costPedagio = travel.pedagioIda + travel.pedagioVolta;
    const totalCost = costGasolina + costPedagio; // Assuming no taxes as per prompt
    
    const netProfit = totalRevenue - totalCost;
    const totalHours = hours.consultoriaOnline + hours.instrutoriaOnline + hours.consultoriaPresencial + hours.instrutoriaPresencial + hours.elaboracaoMaterial;
    const effectiveHourlyRate = totalHours > 0 ? netProfit / totalHours : 0;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    return {
      revenueHoras,
      revenueDeslocamento,
      revenueDiarias,
      totalRevenue,
      costGasolina,
      totalCost,
      netProfit,
      totalHours,
      effectiveHourlyRate,
      profitMargin
    };
  }, [rates, hours, travel]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const acceptedItems = history.filter(item => item.status === 'accepted');
  const totalMensalFaturamento = acceptedItems.reduce((acc, item) => acc + item.totalRevenue, 0);
  const totalMensalHoras = acceptedItems.reduce((acc, item) => acc + item.revenueHoras, 0);
  const totalMensalLucro = acceptedItems.reduce((acc, item) => acc + item.netProfit, 0);

  return (
    <>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="flex items-center space-x-3 mb-8">
          <div className="p-3 bg-blue-600 text-white rounded-xl shadow-sm">
            <Calculator size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Viabilidade Sebrae</h1>
            <p className="text-slate-500 text-sm">Análise financeira inteligente de contratos</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Horas de Trabalho */}
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center space-x-2 mb-4 text-blue-700">
                <Clock size={20} />
                <h2 className="text-lg font-semibold">Horas de Trabalho</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Consultoria Online</label>
                  <div className="relative">
                    <input type="number" min="0" name="consultoriaOnline" value={hours.consultoriaOnline || ''} onChange={handleHourChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">h</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Instrutoria Online</label>
                  <div className="relative">
                    <input type="number" min="0" name="instrutoriaOnline" value={hours.instrutoriaOnline || ''} onChange={handleHourChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">h</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Consultoria Presencial</label>
                  <div className="relative">
                    <input type="number" min="0" name="consultoriaPresencial" value={hours.consultoriaPresencial || ''} onChange={handleHourChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">h</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Instrutoria Presencial</label>
                  <div className="relative">
                    <input type="number" min="0" name="instrutoriaPresencial" value={hours.instrutoriaPresencial || ''} onChange={handleHourChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">h</span>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-600 mb-1">Elaboração de Material (Consultoria)</label>
                  <div className="relative">
                    <input type="number" min="0" name="elaboracaoMaterial" value={hours.elaboracaoMaterial || ''} onChange={handleHourChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">h</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Deslocamento e Hospedagem */}
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center space-x-2 mb-4 text-emerald-600">
                <MapPin size={20} />
                <h2 className="text-lg font-semibold">Deslocamento e Hospedagem</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Ida */}
                <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-medium text-slate-700 flex items-center"><Car size={16} className="mr-2"/> Trajeto de Ida</h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Distância Cobrada (Reembolso)</label>
                    <div className="relative">
                      <input type="number" min="0" name="idaCobrada" value={travel.idaCobrada || ''} onChange={handleTravelChange} className="w-full pl-3 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0" />
                      <span className="absolute right-3 top-2.5 text-slate-400 text-sm">km</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Distância Real (Custo)</label>
                    <div className="relative">
                      <input type="number" min="0" name="idaReal" value={travel.idaReal || ''} onChange={handleTravelChange} className="w-full pl-3 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0" />
                      <span className="absolute right-3 top-2.5 text-slate-400 text-sm">km</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Pedágio (Custo)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 text-sm">R$</span>
                      <input type="number" min="0" step="0.01" name="pedagioIda" value={travel.pedagioIda || ''} onChange={handleTravelChange} className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0,00" />
                    </div>
                  </div>
                </div>

                {/* Volta */}
                <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-medium text-slate-700 flex items-center"><Car size={16} className="mr-2"/> Trajeto de Volta</h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Distância Cobrada (Reembolso)</label>
                    <div className="relative">
                      <input type="number" min="0" name="voltaCobrada" value={travel.voltaCobrada || ''} onChange={handleTravelChange} className="w-full pl-3 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0" />
                      <span className="absolute right-3 top-2.5 text-slate-400 text-sm">km</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Distância Real (Custo)</label>
                    <div className="relative">
                      <input type="number" min="0" name="voltaReal" value={travel.voltaReal || ''} onChange={handleTravelChange} className="w-full pl-3 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0" />
                      <span className="absolute right-3 top-2.5 text-slate-400 text-sm">km</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Pedágio (Custo)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 text-sm">R$</span>
                      <input type="number" min="0" step="0.01" name="pedagioVolta" value={travel.pedagioVolta || ''} onChange={handleTravelChange} className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0,00" />
                    </div>
                  </div>
                </div>

                {/* Diárias */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-600 mb-1">Quantidade de Diárias (Ajuda de Custo)</label>
                  <div className="relative">
                    <input type="number" min="0" name="diarias" value={travel.diarias || ''} onChange={handleTravelChange} className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none" placeholder="0" />
                    <span className="absolute right-3 top-2.5 text-slate-400 text-sm">dias</span>
                  </div>
                </div>

              </div>
            </section>

            {/* Configurações */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <button 
                onClick={() => setShowSettings(!showSettings)}
                className="w-full flex items-center justify-between p-4 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Settings size={18} />
                  <span className="font-medium">Configurações de Valores</span>
                </div>
                {showSettings ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              
              {showSettings && (
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Consultoria (R$/h)</label>
                    <input type="number" step="0.01" name="consultoria" value={rates.consultoria} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Instrutoria (R$/h)</label>
                    <input type="number" step="0.01" name="instrutoria" value={rates.instrutoria} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Reembolso (R$/km)</label>
                    <input type="number" step="0.01" name="reembolsoKm" value={rates.reembolsoKm} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Diária (R$)</label>
                    <input type="number" step="0.01" name="diaria" value={rates.diaria} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Gasolina (R$/l)</label>
                    <input type="number" step="0.01" name="gasolina" value={rates.gasolina} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Consumo (km/l)</label>
                    <input type="number" step="0.1" name="consumo" value={rates.consumo} onChange={handleRateChange} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
                  </div>
                  <div className="md:col-span-3 mt-2 pt-4 border-t border-slate-200">
                    <label className="block text-xs font-medium text-slate-500 mb-1">URL de Integração (Google Sheets / Webhook)</label>
                    <input 
                      type="text" 
                      value={webhookUrl} 
                      onChange={(e) => setWebhookUrl(e.target.value)} 
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm" 
                      placeholder="https://script.google.com/macros/s/.../exec"
                    />
                    <p className="text-xs text-slate-400 mt-1">
                      Insira a URL do seu Google Apps Script para salvar automaticamente as demandas aceitas em uma planilha.
                    </p>
                  </div>
                </div>
              )}
            </section>

          </div>

          {/* Right Column: Results Dashboard */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Main Result Card */}
            <div className={`rounded-3xl p-6 text-white shadow-lg transition-colors duration-500 ${calculations.netProfit > 0 ? 'bg-slate-900' : 'bg-slate-800'}`}>
              <div className="flex justify-between items-start mb-8">
                <div>
                  <p className="text-slate-400 text-sm font-medium mb-1 uppercase tracking-wider">Lucro Líquido</p>
                  <h2 className={`text-4xl font-bold tracking-tight ${calculations.netProfit < 0 ? 'text-red-400' : 'text-white'}`}>
                    {formatCurrency(calculations.netProfit)}
                  </h2>
                </div>
                <div className={`p-3 rounded-2xl ${calculations.netProfit >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                  <DollarSign size={24} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Margem de Lucro</p>
                  <p className="text-xl font-semibold">{calculations.profitMargin.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Valor Hora Efetivo</p>
                  <p className="text-xl font-semibold">{formatCurrency(calculations.effectiveHourlyRate)}<span className="text-sm text-slate-400 font-normal">/h</span></p>
                </div>
              </div>
            </div>

            {/* Breakdown Cards */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
              <h3 className="font-semibold text-slate-800 flex items-center">
                <FileText size={18} className="mr-2 text-slate-400" />
                Resumo Financeiro
              </h3>

              <div className="space-y-4">
                {/* Receitas */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Faturamento Total</span>
                    <span className="font-semibold text-slate-800">{formatCurrency(calculations.totalRevenue)}</span>
                  </div>
                  <div className="space-y-2 pl-4 border-l-2 border-slate-100">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Horas Trabalhadas</span>
                      <span className="text-slate-700">{formatCurrency(calculations.revenueHoras)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Reembolso KM</span>
                      <span className="text-slate-700">{formatCurrency(calculations.revenueDeslocamento)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Diárias</span>
                      <span className="text-slate-700">{formatCurrency(calculations.revenueDiarias)}</span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-100 w-full" />

                {/* Custos */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Custo Total</span>
                    <span className="font-semibold text-red-600">-{formatCurrency(calculations.totalCost)}</span>
                  </div>
                  <div className="space-y-2 pl-4 border-l-2 border-slate-100">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Combustível (Ida + Volta)</span>
                      <span className="text-slate-700">{formatCurrency(calculations.costGasolina)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Pedágios (Ida + Volta)</span>
                      <span className="text-slate-700">{formatCurrency(travel.pedagioIda + travel.pedagioVolta)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Impostos</span>
                      <span className="text-slate-700">R$ 0,00</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Alert/Tip */}
              {calculations.totalHours > 0 && calculations.effectiveHourlyRate < rates.consultoria && (
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3 text-amber-800">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <p className="text-sm leading-relaxed">
                    <strong>Atenção:</strong> O valor da sua hora efetiva ({formatCurrency(calculations.effectiveHourlyRate)}) está abaixo do valor base de consultoria ({formatCurrency(rates.consultoria)}). Os custos de deslocamento podem estar consumindo sua margem.
                  </p>
                </div>
              )}
              
              {calculations.totalHours > 0 && calculations.effectiveHourlyRate >= rates.consultoria && (
                <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3 text-emerald-800">
                  <TrendingUp size={18} className="shrink-0 mt-0.5" />
                  <p className="text-sm leading-relaxed">
                    <strong>Viável:</strong> O contrato apresenta boa rentabilidade. O valor da sua hora efetiva está saudável.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-4 mt-6 pt-6 border-t border-slate-100">
                <button 
                  onClick={handleReject}
                  className="flex-1 flex items-center justify-center space-x-2 py-3 px-4 bg-white border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors font-medium"
                >
                  <XCircle size={20} />
                  <span>Rejeitar</span>
                </button>
                <button 
                  onClick={handleAcceptClick}
                  className="flex-1 flex items-center justify-center space-x-2 py-3 px-4 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors font-medium shadow-sm"
                >
                  <CheckCircle size={20} />
                  <span>Dar o Aceite</span>
                </button>
              </div>

            </div>

          </div>
        </div>

        {/* Histórico e Controle Mensal */}
        {history.length > 0 && (
          <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800 flex items-center">
                <History className="mr-2 text-blue-600" size={24} />
                Controle Mensal & Histórico
              </h2>
              <button 
                onClick={() => setHistory([])}
                className="text-sm text-slate-500 hover:text-red-600 flex items-center transition-colors"
              >
                <Trash2 size={16} className="mr-1" /> Limpar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-slate-500 text-sm mb-1">Faturamento Aceito</p>
                <p className="text-2xl font-bold text-slate-800">{formatCurrency(totalMensalFaturamento)}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-slate-500 text-sm mb-1">Lucro Líquido Aceito</p>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalMensalLucro)}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-slate-500 text-sm mb-1">Demandas Aceitas</p>
                <p className="text-2xl font-bold text-blue-600">{acceptedItems.length} <span className="text-sm font-normal text-slate-500">de {history.length}</span></p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Data Análise</th>
                    <th className="px-4 py-3">Demanda</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Faturamento</th>
                    <th className="px-4 py-3">Lucro</th>
                    <th className="px-4 py-3">Horas (R$)</th>
                    <th className="px-4 py-3">Ida (km)</th>
                    <th className="px-4 py-3">Volta (km)</th>
                    <th className="px-4 py-3 rounded-tr-lg">Diárias</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {new Date(item.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3">
                        {item.demandaCodigo ? (
                          <div>
                            <p className="font-medium text-slate-800 text-xs">{item.demandaCodigo}</p>
                            {item.demandaDescricao && <p className="text-slate-500 text-[10px] truncate max-w-[120px]" title={item.demandaDescricao}>{item.demandaDescricao}</p>}
                            {item.demandaData && <p className="text-slate-400 text-[10px]">{item.demandaData}</p>}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {item.status === 'accepted' ? 'Aceito' : 'Rejeitado'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{formatCurrency(item.totalRevenue)}</td>
                      <td className={`px-4 py-3 font-medium ${item.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {formatCurrency(item.netProfit)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatCurrency(item.revenueHoras)}</td>
                      <td className="px-4 py-3 text-slate-600">{item.idaCobrada}</td>
                      <td className="px-4 py-3 text-slate-600">{item.voltaCobrada}</td>
                      <td className="px-4 py-3 text-slate-600">{item.diarias}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>

    {/* Modal de Aceite */}
    {showAcceptModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 border-b border-slate-100">
            <h3 className="text-xl font-bold text-slate-800 flex items-center">
              <CheckCircle className="mr-2 text-emerald-600" size={24} />
              Confirmar Aceite
            </h3>
            <p className="text-slate-500 text-sm mt-1">Insira os dados da demanda para controle.</p>
          </div>
          
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Código da Demanda</label>
              <input 
                type="text" 
                value={demandaInfo.codigo}
                onChange={(e) => setDemandaInfo({...demandaInfo, codigo: e.target.value})}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                placeholder="Ex: DEM-2023-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Descrição Breve</label>
              <input 
                type="text" 
                value={demandaInfo.descricao}
                onChange={(e) => setDemandaInfo({...demandaInfo, descricao: e.target.value})}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                placeholder="Ex: Consultoria Financeira MEI"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data(s) de Execução</label>
              <input 
                type="text" 
                value={demandaInfo.data}
                onChange={(e) => setDemandaInfo({...demandaInfo, data: e.target.value})}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                placeholder="Ex: 15/10 a 20/10"
              />
            </div>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
            <button 
              onClick={() => setShowAcceptModal(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button 
              onClick={confirmAccept}
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-600 text-white font-medium hover:bg-emerald-700 rounded-lg transition-colors shadow-sm flex items-center disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar e Aceitar'
              )}
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
}
