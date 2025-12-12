import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatCurrency, formatNumber } from "@/lib/calculations";
import { SolarResultData } from "@/types";
import { ArrowUpCircle, ArrowDownCircle, Zap, Wallet } from "lucide-react";

interface SolarKPIsProps {
    results: SolarResultData;
    autoconsumoOverride?: number;
}

export function SolarKPIs({ results, autoconsumoOverride }: SolarKPIsProps) {
    const autoconsumoVal = autoconsumoOverride !== undefined ? autoconsumoOverride : results.autoconsumo;

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-l-4 border-l-green-500">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Economia Total</CardTitle>
                    <Wallet className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(results.savings)}
                    </div>
                    <p className="text-xs text-slate-500">
                        {results.isProfit ? "Redução na conta" : "Sem economia"}
                    </p>
                </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Consumo Real Total</CardTitle>
                    <Zap className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">
                        {formatNumber(results.totalConsumption)} kWh
                    </div>
                    <p className="text-xs text-slate-500">
                        Soma do Autoconsumo + Rede
                    </p>
                </CardContent>
            </Card>

            <Card className="border-l-4 border-l-yellow-500">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Autoconsumo Total</CardTitle>
                    <ArrowDownCircle className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">
                        {formatNumber(autoconsumoVal)} kWh
                    </div>
                    <p className="text-xs text-slate-500">
                        Energia que não passou pelo medidor
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
