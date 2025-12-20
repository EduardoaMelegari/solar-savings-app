import React from "react";
import { formatCurrency, formatNumber, calculateSolarSavings } from "@/lib/calculations";
import { MonthlyData, AggregateResult, ClientData, getMonthName } from "@/types";

interface SolarTechnicalReportProps {
    clientData: ClientData;
    monthlyData: MonthlyData[];
    aggregateResult: AggregateResult;
}

export const SolarTechnicalReport = React.forwardRef<HTMLDivElement, SolarTechnicalReportProps>(
    ({ clientData, monthlyData, aggregateResult }, ref) => {

        const monthlyDetails = monthlyData.map(m => {
            const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : m;
            const res = calculateSolarSavings(calcData);
            return {
                ...m,
                ...res,
                displayDate: `${getMonthName(m.month).substr(0, 3)}/${m.year}`
            };
        });

        // Helper to safe-format numbers
        const fNum = (n?: number) => formatNumber(n || 0);
        const fCur = (n?: number) => formatCurrency(n || 0);

        return (
            <div ref={ref} className="p-8 bg-white text-slate-900 w-full max-w-[210mm] mx-auto print:max-w-none print:mx-0 font-sans">

                {/* Header */}
                <div className="border-b-2 border-slate-800 pb-4 mb-6 flex justify-between items-end">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-wider">Relatório Técnico Detalhado</h1>
                        <p className="text-slate-500 text-sm mt-1">Análise de Compensação - Grupo A</p>
                    </div>
                    <div className="text-right">
                        <img src="/solturi.svg" alt="Solturi" className="h-8 mb-1 ml-auto" />
                        <p className="text-xs text-slate-400">Gerado em {new Date().toLocaleDateString()}</p>
                    </div>
                </div>

                {/* Client Info Compact */}
                <div className="bg-slate-100 p-3 rounded mb-6 text-sm grid grid-cols-2 gap-4 border border-slate-300">
                    <div><span className="font-bold">Cliente:</span> {clientData.name}</div>
                    <div><span className="font-bold">UC:</span> {clientData.uc}</div>
                    <div className="col-span-2"><span className="font-bold">Endereço:</span> {clientData.address}</div>
                    <div><span className="font-bold">Modalidade:</span> {clientData.isGroupA ? "Grupo A (Binômia)" : "Grupo B (Convencional)"}</div>
                </div>

                {/* Technical Table */}
                <div className="break-inside-avoid">
                    <h3 className="text-sm font-bold uppercase mb-2 text-slate-700">Demonstrativo de Compensação (Tabela 1.55)</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-[10px] border-collapse border border-slate-300">
                            <thead>
                                <tr className="bg-slate-200">
                                    <th className="border border-slate-300 p-1 text-left">Mês</th>
                                    {/* Input / Real Usage */}
                                    <th className="border border-slate-300 p-1 text-right bg-blue-50">Cons. Real FP</th>
                                    <th className="border border-slate-300 p-1 text-right bg-blue-50">Cons. Real P</th>
                                    <th className="border border-slate-300 p-1 text-right bg-yellow-50">Geração</th>
                                    <th className="border border-slate-300 p-1 text-right bg-yellow-50">Injetado</th>
                                    <th className="border border-slate-300 p-1 text-right bg-green-50">Autocons.</th>

                                    {/* Compensation Math */}
                                    <th className="border border-slate-300 p-1 text-right font-bold text-slate-600">Saldo FP</th>
                                    <th className="border border-slate-300 p-1 text-right text-purple-700" title="Excedente FP / 1.55">Créditos P Gerados</th>
                                    <th className="border border-slate-300 p-1 text-right text-purple-700">Créditos P Usados</th>

                                    {/* Final Billing */}
                                    <th className="border border-slate-300 p-1 text-right bg-red-50">Faturado FP</th>
                                    <th className="border border-slate-300 p-1 text-right bg-red-50">Faturado P</th>
                                    <th className="border border-slate-300 p-1 text-right font-bold">Custo Final</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyDetails.map(m => {
                                    const saldoFP = (m.injected || 0) - (m.consumedGridForaPonta || 0); // Visual surplus

                                    return (
                                        <tr key={m.id} className="border-b border-slate-200 hover:bg-slate-50">
                                            <td className="border border-slate-300 p-1 font-medium">{m.displayDate}</td>

                                            <td className="border border-slate-300 p-1 text-right text-slate-600">{fNum(m.realConsFP)}</td>
                                            <td className="border border-slate-300 p-1 text-right text-slate-600">{fNum(m.realConsPonta)}</td>

                                            <td className="border border-slate-300 p-1 text-right text-slate-800">{fNum(m.generation)}</td>
                                            <td className="border border-slate-300 p-1 text-right text-slate-800">{fNum(m.injected)}</td>
                                            <td className="border border-slate-300 p-1 text-right text-slate-500 italic">{fNum(m.autoconsumo)}</td>

                                            {/* Logic Display */}
                                            <td className="border border-slate-300 p-1 text-right font-semibold">
                                                {saldoFP > 0 ? <span className="text-green-600">+{fNum(saldoFP)}</span> : <span className="text-red-400">{fNum(saldoFP)}</span>}
                                            </td>
                                            <td className="border border-slate-300 p-1 text-right text-purple-700 font-medium">
                                                {fNum(m.creditsGenerated)}
                                            </td>
                                            <td className="border border-slate-300 p-1 text-right text-purple-700">
                                                {fNum(m.creditsUsed)}
                                            </td>

                                            {/* Bill */}
                                            <td className="border border-slate-300 p-1 text-right text-red-700">{fNum(m.billedFP)}</td>
                                            <td className="border border-slate-300 p-1 text-right text-red-700">{fNum(m.billedPonta)}</td>
                                            <td className="border border-slate-300 p-1 text-right font-bold">{fCur(m.costWithSolar)}</td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                            <tfoot className="bg-slate-100 font-bold">
                                <tr>
                                    <td className="border border-slate-300 p-1">TOTAL</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(aggregateResult.totalRealConsumption)}</td>
                                    <td className="border border-slate-300 p-1 text-right">-</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + b.generation, 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">-</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + b.autoconsumo, 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">-</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + (b.creditsGenerated || 0), 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + (b.creditsUsed || 0), 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + (b.billedFP || 0), 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">{fNum(monthlyDetails.reduce((a, b) => a + (b.billedPonta || 0), 0))}</td>
                                    <td className="border border-slate-300 p-1 text-right">{fCur(aggregateResult.totalCostWithSolar)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 text-xs text-yellow-800 rounded">
                    <strong>Nota Técnica:</strong> A conversão de excedente Fora Ponta para Abatimento na Ponta utiliza o Fator de Ajuste T (1.55).
                    Isso significa que cada 155 kWh injetados e não consumidos no Fora Ponta geram 100 kWh de crédito para abater no consumo de Ponta.
                </div>

            </div>
        );
    }
);
SolarTechnicalReport.displayName = "SolarTechnicalReport";
