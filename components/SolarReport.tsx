import React from "react";
import { formatCurrency, formatNumber, calculateSolarSavings } from "@/lib/calculations";
import { MonthlyData, AggregateResult, ClientData, getMonthName } from "@/types";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
    PieChart, Pie, Cell, LabelList
} from "recharts";

interface SolarReportProps {
    clientData: ClientData;
    monthlyData: MonthlyData[];
    aggregateResult: AggregateResult;
}

export const SolarReport = React.forwardRef<HTMLDivElement, SolarReportProps>(
    ({ clientData, monthlyData, aggregateResult }, ref) => {

        // Recalculate monthly details for table with PreSolar Logic
        const monthlyDetails = monthlyData.map(m => {
            const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : m;
            const res = calculateSolarSavings(calcData);
            return {
                ...m,
                ...res,
                displayDate: `${getMonthName(m.month)}/${m.year}`
            };
        });

        // Chart Data
        // Chart Data
        let previousConsumption = 0;
        const trendData = monthlyDetails.map((m, index) => {
            const pct = m.costWithoutSolar > 0 ? ((m.costWithoutSolar - m.costWithSolar) / m.costWithoutSolar) * 100 : 0;
            const currentConsumption = m.totalConsumption;

            // Color Logic
            let fill = "#22c55e"; // Green default
            let isIncrease = false;
            let changeLabel = "";

            if (index > 0) {
                if (currentConsumption > previousConsumption) {
                    fill = "#ef4444"; // Red
                    isIncrease = true;
                }
                if (previousConsumption > 0) {
                    const changePct = ((currentConsumption - previousConsumption) / previousConsumption) * 100;
                    if (Math.abs(changePct) > 1) { // Only show significant changes
                        changeLabel = `${changePct > 0 ? '+' : ''}${changePct.toFixed(0)}%`;
                    }
                }
            }
            previousConsumption = currentConsumption;

            return {
                name: `${getMonthName(m.month).substr(0, 3)}/${m.year}`,
                "Sem Solar": m.costWithoutSolar,
                "Com Solar": m.costWithSolar,
                savingsLabel: `${pct.toFixed(0)}%`,
                "Consumo": currentConsumption,
                fill: fill,
                changeLabel: changeLabel
            };
        });

        const totalAutoconsumo = monthlyDetails.reduce((acc, m) => acc + m.autoconsumo, 0);
        const totalInjected = monthlyDetails.reduce((acc, m) => acc + (m.isPreSolar ? 0 : m.injected), 0);

        const pieData = [
            { name: "Autoconsumo", value: totalAutoconsumo },
            { name: "Injetado", value: totalInjected },
        ];
        const COLORS = ["#eab308", "#3b82f6"];

        // Per-Plant Calculation
        const plantStats = React.useMemo(() => {
            const units = clientData.units || [{ id: 'default', name: 'Inversor Principal' }];
            const totalGen = monthlyDetails.reduce((acc, m) => acc + m.generation, 0);

            return units.map(unit => {
                const unitGen = monthlyDetails.reduce((acc, m) => {
                    const mapVal = m.generationMap ? m.generationMap[unit.id] : 0;
                    // Fallback for legacy single unit if map doesn't exist but generation does
                    // If map is empty and unit is default/first, assume full generation (legacy support)
                    if ((!m.generationMap || Object.keys(m.generationMap).length === 0) && units.length === 1) {
                        return acc + m.generation;
                    }
                    return acc + (mapVal || 0);
                }, 0);

                const share = totalGen > 0 ? unitGen / totalGen : 0;
                const savingsShare = aggregateResult.totalSavings * share;

                return {
                    name: unit.name,
                    generation: unitGen,
                    share: share,
                    savings: savingsShare
                };
            }).sort((a, b) => b.generation - a.generation);
        }, [monthlyDetails, clientData.units, aggregateResult.totalSavings]);

        return (
            <div ref={ref} className="p-4 bg-white text-slate-900 w-full max-w-[210mm] mx-auto print:max-w-none print:mx-0">

                {/* Header */}
                <div className="border-b-2 border-slate-800 pb-4 mb-4 flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 uppercase tracking-wider">RELATÓRIO USINA FOTOVOLTAICA</h1>
                        <p className="text-slate-500 mt-1">Simulação de Energia Solar</p>
                    </div>
                    <div className="text-right">
                        <img src="/solturi.svg" alt="Solturi" className="h-8 mb-1 ml-auto" />
                        <p className="text-xs text-slate-400">Gerado em {new Date().toLocaleDateString()}</p>
                    </div>
                </div>

                {/* Client Info */}
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-4">
                    <div>
                        <p className="text-xs uppercase text-slate-500 font-bold mb-1">Cliente</p>
                        <p className="font-semibold text-lg">{clientData.name || "N/A"}</p>
                    </div>
                    <div>
                        <p className="text-xs uppercase text-slate-500 font-bold mb-1">Unidade Consumidora (UC)</p>
                        <p className="font-semibold text-lg">{clientData.uc || "N/A"}</p>
                    </div>
                    <div className="col-span-2">
                        <p className="text-xs uppercase text-slate-500 font-bold mb-1">Endereço</p>
                        <p className="text-slate-700">{clientData.address || "N/A"}</p>
                    </div>
                </div>

                {/* Executive Summary */}
                <div className="mb-4">
                    <h2 className="text-xl font-bold border-l-4 border-green-500 pl-3 mb-4">Resumo do Período ({monthlyDetails.length} meses)</h2>
                    <div className="grid grid-cols-3 gap-6">
                        <div className="text-center p-4 border rounded bg-green-50 border-green-100">
                            <p className="text-sm text-green-700 font-medium">Economia Total Estimada</p>
                            <p className="text-3xl font-bold text-green-700 mt-1">{formatCurrency(aggregateResult.totalSavings)}</p>
                        </div>
                        <div className="text-center p-4 border rounded">
                            <p className="text-sm text-slate-500 font-medium">Consumo Real Total</p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">{formatNumber(aggregateResult.totalRealConsumption)} kWh</p>
                        </div>
                        <div className="text-center p-4 border rounded">
                            <p className="text-sm text-slate-500 font-medium">Autoconsumo Total</p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">{formatNumber(totalAutoconsumo)} kWh</p>
                        </div>
                    </div>
                </div>

                {/* Plant Performance Breakdown */}
                <div className="mb-4 break-inside-avoid">
                    <h3 className="text-sm font-bold text-slate-500 mb-2 uppercase">Desempenho por Usina</h3>
                    <table className="w-full text-sm border-collapse border border-slate-200 rounded-lg overflow-hidden">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-2 text-left text-slate-600">Usina / Inversor</th>
                                <th className="p-2 text-right text-slate-600">Geração Total (kWh)</th>
                                <th className="p-2 text-right text-slate-600">Participação</th>
                                <th className="p-2 text-right text-green-700">Economia Gerada (Est.)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {plantStats.map((plant, idx) => (
                                <tr key={idx} className="border-t border-slate-100">
                                    <td className="p-2 font-medium">{plant.name}</td>
                                    <td className="p-2 text-right">{formatNumber(plant.generation)}</td>
                                    <td className="p-2 text-right text-slate-500">{(plant.share * 100).toFixed(1)}%</td>
                                    <td className="p-2 text-right font-bold text-green-600">{formatCurrency(plant.savings)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>


                {/* Charts Section - Forced height for print */}
                <div className="mb-8 break-inside-avoid">
                    <div className="grid grid-cols-2 gap-8 mb-6">
                        <div>
                            <h3 className="text-sm font-bold text-slate-500 mb-2 uppercase text-center">Comparativo Financeiro</h3>
                            <div className="h-[200px] border rounded p-2 flex justify-center items-center">
                                <BarChart width={300} height={180} data={trendData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" fontSize={10} />
                                    <YAxis tickFormatter={(val) => `R$${val}`} fontSize={10} />
                                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                                    <Bar dataKey="Sem Solar" fill="#ef4444" isAnimationActive={false} />
                                    <Bar dataKey="Com Solar" fill="#22c55e" isAnimationActive={false}>
                                        <LabelList dataKey="savingsLabel" position="top" style={{ fontSize: '9px', fill: '#15803d', fontWeight: 'bold' }} />
                                    </Bar>
                                </BarChart>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-500 mb-2 uppercase text-center">Distribuição de Energia (kWh)</h3>
                            <div className="h-[200px] border rounded p-2 flex justify-center items-center">
                                <PieChart width={300} height={180}>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={50}
                                        fill="#8884d8"
                                        dataKey="value"
                                        label={{ fontSize: 9 }}
                                        isAnimationActive={false}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                                </PieChart>
                            </div>
                        </div>
                    </div>

                    {/* New Consumption Chart */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-500 mb-2 uppercase text-center">Evolução do Consumo (kWh)</h3>
                        <div className="h-[200px] border rounded p-2 flex justify-center items-center">
                            <BarChart width={600} height={180} data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" fontSize={10} />
                                <YAxis fontSize={10} />
                                <Legend wrapperStyle={{ fontSize: '10px' }} />
                                <Bar
                                    dataKey="Consumo"
                                    name="Consumo Total (kWh)"
                                    isAnimationActive={false}
                                >
                                    {
                                        trendData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))
                                    }
                                    <LabelList
                                        dataKey="changeLabel"
                                        position="top"
                                        style={{ fontSize: '9px', fontWeight: 'bold' }}
                                    />
                                </Bar>
                            </BarChart>
                        </div>
                    </div>
                </div>

                {/* Detailed Table */}
                <div className="break-inside-avoid">
                    <h2 className="text-xl font-bold border-l-4 border-slate-500 pl-3 mb-4">Detalhamento Mensal</h2>
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr className="bg-slate-100 border-b border-slate-300">
                                <th className="p-2 text-left">Mês/Ano</th>
                                <th className="p-2 text-right">Geração (kWh)</th>
                                <th className="p-2 text-right">Consumo (kWh)</th>
                                <th className="p-2 text-right">Sem Solar (R$)</th>
                                <th className="p-2 text-right">Com Solar (R$)</th>
                                <th className="p-2 text-right font-bold text-green-700">Economia (R$)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {monthlyDetails.map(m => (
                                <tr key={m.id} className={`border-b border-slate-200 ${m.isPreSolar ? "bg-slate-50 italic text-slate-500" : ""}`}>
                                    <td className="p-2 font-medium whitespace-nowrap">
                                        {m.displayDate}
                                        {m.isPreSolar && <span className="ml-2 text-[10px] bg-slate-200 px-1.5 py-0.5 rounded border border-slate-300">Pré</span>}
                                        {m.isGroupA && <span className="ml-2 text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200">Grp A</span>}
                                    </td>
                                    <td className="p-2 text-right">{m.generation}</td>
                                    <td className="p-2 text-right">
                                        {m.isGroupA ? (
                                            <div className="flex flex-col text-xs text-right">
                                                <span>P: {formatNumber(m.realConsPonta || 0)}</span>
                                                <span>FP: {formatNumber(m.realConsFP || 0)}</span>
                                            </div>
                                        ) : (
                                            formatNumber(m.totalConsumption)
                                        )}
                                    </td>
                                    <td className="p-2 text-right">{formatCurrency(m.costWithoutSolar)}</td>
                                    <td className="p-2 text-right">{formatCurrency(m.costWithSolar)}</td>
                                    <td className="p-2 text-right font-bold text-green-600">{formatCurrency(m.savings)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>



            </div>
        );
    }
);
SolarReport.displayName = "SolarReport";
