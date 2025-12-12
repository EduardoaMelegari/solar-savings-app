import React from "react";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { formatCurrency, formatNumber, calculateSolarSavings } from "@/lib/calculations";
import { MonthlyData, getMonthName } from "@/types";
import { FileSpreadsheet, Factory } from "lucide-react";

interface SolarTableProps {
    monthlyData: MonthlyData[];
    onSelectMonth?: (id: string) => void;
}

export function SolarTable({ monthlyData, onSelectMonth }: SolarTableProps) {

    // Recalculate monthly details
    const rows = monthlyData.map(m => {
        // Pre-Solar Logic: Visual only or calculation? 
        // Logic: if PreSolar, gen=0. But we want to show what was entered maybe? 
        // No, consistent with charts: use calculated values.
        const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : { ...m, isGroupA: m.isGroupA }; // Ensure group A flag is respected if passed in m
        // Actually, m comes from SolarApp logic which already merges global flag if we mapped it.
        // Let's rely on m properties.
        const res = calculateSolarSavings(m);
        return {
            ...m,
            ...res,
            displayDate: `${getMonthName(m.month).substr(0, 3)}/${m.year}`
        };
    });

    return (
        <Card className="mt-6">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-slate-500" />
                    Detalhamento Mensal
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto rounded-md border border-slate-200">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                            <tr>
                                <th className="px-4 py-3">Mês/Ano</th>
                                <th className="px-4 py-3 text-right">Geração (kWh)</th>
                                <th className="px-4 py-3 text-right">Consumo (kWh)</th>
                                <th className="px-4 py-3 text-right">Custo Sem Solar</th>
                                <th className="px-4 py-3 text-right">Custo Com Solar</th>
                                <th className="px-4 py-3 text-right text-green-700">Economia</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.map((row) => (
                                <tr
                                    key={row.id}
                                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${row.isPreSolar ? "bg-slate-50/50" : ""}`}
                                    onClick={() => onSelectMonth?.(row.id)}
                                >
                                    <td className="px-4 py-3 font-medium text-slate-900">
                                        <div className="flex items-center gap-2">
                                            {row.displayDate}
                                            {row.isPreSolar && (
                                                <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                                                    Pré
                                                </span>
                                            )}
                                            {row.isGroupA && (
                                                <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full flex items-center gap-0.5" title="Grupo A">
                                                    <Factory className="w-3 h-3" />
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">
                                        {row.isPreSolar ? "-" : row.generation}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">
                                        {row.isGroupA ? (
                                            <div className="flex flex-col text-xs items-end">
                                                <span title="Real Ponta" className="text-purple-600 font-medium">P: {formatNumber(row.realConsPonta || 0)}</span>
                                                <span title="Real F. Ponta (Rede + Solar)" className="text-slate-500">FP: {formatNumber(row.realConsFP || 0)}</span>
                                            </div>
                                        ) : (
                                            formatNumber(row.totalConsumption)
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">
                                        {formatCurrency(row.costWithoutSolar)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600 font-medium">
                                        {formatCurrency(row.costWithSolar)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-bold text-green-600">
                                        {formatCurrency(row.savings)}
                                    </td>
                                </tr>
                            ))}
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                        Nenhuma simulação registrada.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        {rows.length > 0 && (
                            <tfoot className="bg-slate-50 font-medium border-t border-slate-200">
                                <tr>
                                    <td className="px-4 py-3">Total</td>
                                    <td className="px-4 py-3 text-right">
                                        {formatNumber(rows.reduce((acc, r) => acc + (r.isPreSolar ? 0 : r.generation), 0))}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {/* Summing generic total consumption for simplicity in footer */}
                                        {formatNumber(rows.reduce((acc, r) => acc + r.totalConsumption, 0))}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {formatCurrency(rows.reduce((acc, r) => acc + r.costWithoutSolar, 0))}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {formatCurrency(rows.reduce((acc, r) => acc + r.costWithSolar, 0))}
                                    </td>
                                    <td className="px-4 py-3 text-right text-green-700 font-bold">
                                        {formatCurrency(rows.reduce((acc, r) => acc + r.savings, 0))}
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </CardContent>
        </Card>
    );
}
