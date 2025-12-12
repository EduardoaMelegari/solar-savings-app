"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatCurrency, calculateSolarSavings } from "@/lib/calculations";
import { MonthlyData, AggregateResult, getMonthName } from "@/types";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    LineChart,
    Line,
    ReferenceLine
} from "recharts";

interface SolarChartsProps {
    monthlyData: MonthlyData[];
    aggregateResult: AggregateResult;
}

export function SolarCharts({ monthlyData, aggregateResult }: SolarChartsProps) {
    const trendData = monthlyData.map(m => {
        const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : m;
        const res = calculateSolarSavings(calcData);

        const label = `${getMonthName(m.month).substr(0, 3)}/${m.year}`;

        return {
            name: label,
            fullLabel: `${getMonthName(m.month)}/${m.year}`,
            "Sem Solar": res.costWithoutSolar,
            "Com Solar": res.costWithSolar,
            "Economia": res.savings,
            isPreSolar: m.isPreSolar
        };
    });

    return (
        <div className="grid grid-cols-1 gap-6 mt-6">
            {/* Trend Bar Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Evolução Mensal: Custos</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis tickFormatter={(val) => `R$${val}`} />
                                <Tooltip
                                    formatter={(value: number) => formatCurrency(value)}
                                    labelFormatter={(label, payload) => {
                                        if (payload && payload.length > 0) return payload[0].payload.fullLabel;
                                        return label;
                                    }}
                                />
                                <Legend />
                                <Bar dataKey="Sem Solar" fill="#ef4444" radius={[4, 4, 0, 0]} name="Custo Sem Solar" />
                                <Bar dataKey="Com Solar" fill="#22c55e" radius={[4, 4, 0, 0]} name="Custo Com Solar" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Savings Trend Line Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Acumulação de Economia</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis tickFormatter={(val) => `R$${val}`} />
                                <Tooltip
                                    formatter={(value: number) => formatCurrency(value)}
                                    labelFormatter={(label, payload) => {
                                        if (payload && payload.length > 0) return payload[0].payload.fullLabel;
                                        return label;
                                    }}
                                />
                                <Legend />
                                <Line type="monotone" dataKey="Economia" stroke="#16a34a" strokeWidth={3} activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
