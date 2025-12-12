"use client";

import React, { useState, useEffect, useRef } from "react";
import { SolarForm } from "@/components/SolarForm";

import { SolarKPIs } from "@/components/SolarKPIs";
import { SolarCharts } from "@/components/SolarCharts";
import { SolarTable } from "@/components/SolarTable";
import { ClientForm } from "@/components/ClientForm";
import { SolarReport } from "@/components/SolarReport";
import { SolarTechnicalReport } from "@/components/SolarTechnicalReport";
import { ClientList } from "@/components/ClientList";
import { calculateSolarSavings, calculateAggregate } from "@/lib/calculations";
import { MonthlyData, SolarResultData, AggregateResult, ClientData, SavedSimulation } from "@/types";
import { Sun, Printer, Save, FolderOpen, PlusCircle } from "lucide-react";
import { useReactToPrint } from "react-to-print";
// Simple ID generator
const generateId = () => Math.random().toString(36).substr(2, 9);

const DEFAULT_MONTH_DATA = {
    generation: 500,
    injected: 300,
    consumedGrid: 400,
    tariff: 0.92,
    availabilityCost: 50,
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    isPreSolar: false
};

const DEFAULT_UNIT_ID = "default_unit";

export function SolarApp() {
    const [clientData, setClientData] = useState<ClientData>({
        name: "",
        address: "",
        uc: "",
        isGroupA: false,
        units: [{ id: DEFAULT_UNIT_ID, name: "Inversor Principal" }]
    });

    const [months, setMonths] = useState<MonthlyData[]>([
        { id: generateId(), ...DEFAULT_MONTH_DATA }
    ]);
    const [selectedMonthId, setSelectedMonthId] = useState<string>(months[0].id);
    const [reportType, setReportType] = useState<"executive" | "technical">("executive");

    // Persistence State
    const [isClientListOpen, setIsClientListOpen] = useState(false);
    const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>([]);
    const [currentSimulationId, setCurrentSimulationId] = useState<string | null>(null);

    // Sort months chronologically for display/logic
    const sortedMonths = [...months].sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
    });

    const selectedMonth = months.find(m => m.id === selectedMonthId) || months[0];

    const [currentResult, setCurrentResult] = useState<SolarResultData>(() => calculateSolarSavings(selectedMonth));
    const [aggregateResult, setAggregateResult] = useState<AggregateResult>(() => calculateAggregate(months));

    useEffect(() => {
        // Enforce Logic: If PreSolar, Generation and Injected must be 0
        // We do this calculation-side mostly, but good to enforce in state if possible. 
        // Actually, let's trust the input handler.

        const curr = months.find(m => m.id === selectedMonthId) || months[0];

        // Dynamic calc based on Pre-Solar flag AND Global Group A flag
        const calcData = {
            ...curr,
            isGroupA: clientData.isGroupA, // Override local with global
            ...(curr.isPreSolar ? { generation: 0, injected: 0 } : {})
        };

        const newCurrentResult = calculateSolarSavings(calcData);

        // Aggregate considers all, with Global ID
        const processedMonths = months.map(m => ({
            ...m,
            isGroupA: clientData.isGroupA,
            ...(m.isPreSolar ? { generation: 0, injected: 0 } : {})
        }));

        const newAggregate = calculateAggregate(processedMonths);

        setCurrentResult(newCurrentResult);
        setAggregateResult(newAggregate);
    }, [months, selectedMonthId, clientData.isGroupA]); // Re-run when Global settings change

    // Load initial list from local storage
    useEffect(() => {
        const stored = localStorage.getItem("solar_simulations");
        if (stored) {
            try {
                setSavedSimulations(JSON.parse(stored));
            } catch (e) { console.error("Failed to load history", e); }
        }
    }, []);

    // Helper: Save List to Storage
    const persistSimulations = (sims: SavedSimulation[]) => {
        localStorage.setItem("solar_simulations", JSON.stringify(sims));
        setSavedSimulations(sims);
    };

    // Actions
    const handleSave = () => {
        if (!clientData.name) {
            alert("Por favor, preencha o nome do cliente antes de salvar.");
            return;
        }

        const id = currentSimulationId || generateId();
        const newSim: SavedSimulation = {
            id,
            clientData,
            months,
            lastModified: Date.now()
        };

        const existingIndex = savedSimulations.findIndex(s => s.id === id);
        let newIds = [...savedSimulations];
        if (existingIndex >= 0) {
            newIds[existingIndex] = newSim;
        } else {
            newIds.push(newSim);
        }

        persistSimulations(newIds);
        setCurrentSimulationId(id);
        alert("Simulação salva com sucesso!");
    };

    const handleNew = () => {
        if (confirm("Deseja iniciar uma nova simulação? Dados não salvos serão perdidos.")) {
            // Reset with default single unit
            setClientData({
                name: "",
                address: "",
                uc: "",
                isGroupA: false,
                units: [{ id: generateId(), name: "Inversor Principal" }]
            });
            setMonths([{ id: generateId(), ...DEFAULT_MONTH_DATA }]);
            setCurrentSimulationId(null);
            setSelectedMonthId(""); // Force reset selection logic? No, create new months array does it.
            // Actually setSelectedMonthId needs to be updated to the new one
            // We can't easily sync state in this block without the new ID derived from setMonths callback
            // So let's construct explicit new state
            const newM = { id: generateId(), ...DEFAULT_MONTH_DATA };
            setMonths([newM]);
            setSelectedMonthId(newM.id);
        }
    };

    const handleLoadSimulation = (sim: SavedSimulation) => {
        setClientData(sim.clientData);
        setMonths(sim.months);
        setCurrentSimulationId(sim.id);
        if (sim.months.length > 0) {
            setSelectedMonthId(sim.months[0].id);
        }
    };

    const handleDeleteSimulation = (id: string) => {
        if (confirm("Tem certeza que deseja excluir esta simulação?")) {
            const newIds = savedSimulations.filter(s => s.id !== id);
            persistSimulations(newIds);
            if (currentSimulationId === id) {
                handleNew(); // Reset if current deleted
            }
        }
    };

    // Handle Client Data Change
    const handleClientChange = (key: keyof ClientData, value: any) => {
        setClientData(prev => ({ ...prev, [key]: value }));
    };

    const handleInputChange = (key: keyof MonthlyData, value: number | string | boolean | Record<string, number>) => {
        setMonths(prev => prev.map(m => {
            if (m.id === selectedMonthId) {
                // If switching to PreSolar, zero out gen/inj visually (optional, or just logic)
                // Let's keep the values in state but ignore them in logic to avoid data loss if user accidentally clicks.
                return { ...m, [key]: value };
            }
            return m;
        }));
    };

    const handleAddMonth = () => {
        const newId = generateId();
        // Smart Default: Next month of the last added month
        const lastMonth = sortedMonths[sortedMonths.length - 1];
        let nextM = lastMonth.month + 1;
        let nextY = lastMonth.year;
        if (nextM > 12) {
            nextM = 1;
            nextY++;
        }

        const newMonth = {
            id: newId,
            ...DEFAULT_MONTH_DATA,
            month: nextM,
            year: nextY,
            isPreSolar: false // Default to false
        };
        setMonths(prev => [...prev, newMonth]);
        setSelectedMonthId(newId);
    };

    const handleRemoveMonth = (id: string) => {
        if (months.length <= 1) return;
        const newMonths = months.filter(m => m.id !== id);
        setMonths(newMonths);
        if (selectedMonthId === id) {
            setSelectedMonthId(newMonths[0].id);
        }
    };

    // Print Logic
    const componentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: `Relatorio_Solar_${clientData.name || "Cliente"}`,
    });

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                <div className="flex items-center gap-2">
                    <Sun className="w-8 h-8 text-yellow-500 fill-yellow-500 animate-pulse" />
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 hidden sm:block">
                        Solar
                        <span className="text-green-600">Savings</span>
                    </h1>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={handleNew} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full" title="Nova Simulação">
                        <PlusCircle className="w-5 h-5" />
                    </button>
                    <button onClick={() => setIsClientListOpen(true)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full relative" title="Meus Clientes">
                        <FolderOpen className="w-5 h-5" />
                        {savedSimulations.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>}
                    </button>
                    <button onClick={handleSave} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full" title="Salvar">
                        <Save className="w-5 h-5" />
                    </button>
                    <div className="h-6 w-px bg-slate-200 mx-1"></div>

                    {/* Report Type Toggle */}
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 mr-2">
                        <button
                            onClick={() => setReportType("executive")}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${reportType === "executive" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                        >
                            Executivo
                        </button>
                        <button
                            onClick={() => setReportType("technical")}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${reportType === "technical" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                        >
                            Técnico
                        </button>
                    </div>



                    <button
                        onClick={() => handlePrint()}
                        className="flex items-center gap-2 bg-slate-900 text-white px-3 py-2 text-sm rounded-md hover:bg-slate-800 transition-colors"
                    >
                        <Printer className="w-4 h-4" />
                        <span className="hidden sm:inline">Exportar PDF</span>
                    </button>
                </div>
            </header>

            <ClientList
                isOpen={isClientListOpen}
                onClose={() => setIsClientListOpen(false)}
                savedSimulations={savedSimulations}
                onLoad={handleLoadSimulation}
                onDelete={handleDeleteSimulation}
            />

            <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Sidebar / Form Area */}
                    <aside className="w-full lg:w-[350px] shrink-0 print:hidden">
                        <ClientForm data={clientData} onChange={handleClientChange} />
                        <SolarForm
                            currentData={selectedMonth}
                            clientData={clientData}
                            monthsList={sortedMonths}
                            onChange={handleInputChange}
                            onSelectMonth={setSelectedMonthId}
                            onAddMonth={handleAddMonth}
                            onRemoveMonth={handleRemoveMonth}
                        />
                    </aside>

                    {/* Dashboard Area */}
                    <section className="flex-1 min-w-0">
                        <div className="mb-6 flex justify-between items-end">
                            <div>
                                <h2 className="text-xl font-bold mb-1">Resultados da Simulação</h2>
                                <p className="text-slate-500 text-sm">
                                    Análise de {months.length} {months.length === 1 ? 'mês' : 'meses'}.
                                </p>
                            </div>
                        </div>

                        <SolarKPIs
                            results={months.length > 1 ? {
                                savings: aggregateResult.totalSavings,
                                totalConsumption: aggregateResult.totalRealConsumption,
                                autoconsumo: 0,
                                costWithoutSolar: aggregateResult.totalCostWithoutSolar,
                                costWithSolar: aggregateResult.totalCostWithSolar,
                                isProfit: aggregateResult.totalSavings >= 0
                            } : currentResult}
                            autoconsumoOverride={months.length > 1 ?
                                months.reduce((acc, m) => {
                                    const gen = m.isPreSolar ? 0 : m.generation;
                                    const inj = m.isPreSolar ? 0 : m.injected;
                                    return acc + (Math.max(0, gen - inj));
                                }, 0) : undefined
                            }
                        />

                        {/* Pass processed data to charts/table to ensure visual consistency with calc */}
                        <SolarCharts
                            monthlyData={sortedMonths.map(m => ({ ...m, isGroupA: clientData.isGroupA }))}
                            aggregateResult={aggregateResult}
                        />

                        <SolarTable
                            monthlyData={sortedMonths.map(m => ({ ...m, isGroupA: clientData.isGroupA }))}
                            onSelectMonth={setSelectedMonthId}
                        />
                    </section>
                </div>

                {/* Hidden Print Component - Only visible when printing */}
                <div className="hidden print:block">
                    {reportType === "executive" ? (
                        <SolarReport
                            ref={componentRef}
                            clientData={clientData}
                            monthlyData={sortedMonths.map(m => ({ ...m, isGroupA: clientData.isGroupA }))}
                            aggregateResult={aggregateResult}
                        />
                    ) : (
                        <SolarTechnicalReport
                            ref={componentRef}
                            clientData={clientData}
                            monthlyData={sortedMonths.map(m => ({ ...m, isGroupA: clientData.isGroupA }))}
                            aggregateResult={aggregateResult}
                        />
                    )}
                </div>
            </main>
        </div>
    );
}
