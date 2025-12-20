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
    ReferenceLine,
    Cell
} from "recharts";

interface SolarChartsProps {
    monthlyData: MonthlyData[];
    aggregateResult: AggregateResult;
}

export function SolarCharts({ monthlyData, aggregateResult }: SolarChartsProps) {
    let previousConsumption = 0;

    const trendData = monthlyData.map((m, index) => {
        const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : m;
        const res = calculateSolarSavings(calcData);

        const currentConsumption = res.totalConsumption;

        // Determine color: Red if consumption increased, Green if stable/decreased
        // First month is neutral (or green)
        let fill = "#22c55e"; // Green default
        let isIncrease = false;
        let changePct = 0;

        if (index > 0) {
            if (currentConsumption > previousConsumption) {
                fill = "#ef4444"; // Red
                isIncrease = true;
            }
            if (previousConsumption > 0) {
                changePct = ((currentConsumption - previousConsumption) / previousConsumption) * 100;
            }
        }

        previousConsumption = currentConsumption;

        const label = `${getMonthName(m.month).substr(0, 3)}/${m.year}`;

        return {
            name: label,
            fullLabel: `${getMonthName(m.month)}/${m.year}`,
            "Sem Solar": res.costWithoutSolar,
            "Com Solar": res.costWithSolar,
            "Economia": res.savings,
            "Consumo": currentConsumption,
            isPreSolar: m.isPreSolar,
            fill: fill,
            changePct: changePct
        };
    });

    return (
        <div className="grid grid-cols-1 gap-6 mt-6">
            {/* Consumption Trend Bar Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Evolução de Consumo (kWh)</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip
                                    formatter={(value: number, name: string) => {
                                        if (name === "Consumo") return [`${Math.round(value)} kWh`, "Consumo Total"];
                                        return [formatCurrency(value), name];
                                    }}
                                    labelFormatter={(label, payload) => {
                                        if (payload && payload.length > 0) {
                                            const data = payload[0].payload;
                                            const trend = data.changePct !== 0
                                                ? ` (${data.changePct > 0 ? '+' : ''}${data.changePct.toFixed(1)}%)`
                                                : '';
                                            return `${data.fullLabel}${trend}`;
                                        }
                                        return label;
                                    }}
                                    cursor={{ fill: 'transparent' }}
                                />
                                <Legend />
                                <Bar
                                    dataKey="Consumo"
                                    name="Consumo Total"
                                    radius={[4, 4, 0, 0]}
                                    isAnimationActive={true}
                                >
                                    {
                                        trendData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))
                                    }
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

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
