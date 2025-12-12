import React from "react";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { Input, Label } from "@/components/ui";
import { MonthlyData, getMonthName, ClientData } from "@/types";
import { Calculator, Plus, Trash2, ChevronLeft, ChevronRight, Calendar, Zap, Factory } from "lucide-react";

interface SolarFormProps {
    currentData: MonthlyData;
    clientData: ClientData;
    monthsList: MonthlyData[];
    onChange: (key: keyof MonthlyData, value: any) => void;
    onSelectMonth: (id: string) => void;
    onAddMonth: () => void;
    onRemoveMonth: (id: string) => void;
}

export function SolarForm({
    currentData,
    clientData,
    monthsList,
    onChange,
    onSelectMonth,
    onAddMonth,
    onRemoveMonth
}: SolarFormProps) {

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>, key: keyof MonthlyData) => {
        const val = e.target.value;
        const num = parseFloat(val);
        if (!isNaN(num)) {
            onChange(key, num);
        } else {
            onChange(key, val);
        }
    };

    const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>, key: keyof MonthlyData) => {
        onChange(key, e.target.checked);
    };

    const handleUnitGenerationChange = (unitId: string, value: string) => {
        const num = parseFloat(value) || 0;
        const currentMap = currentData.generationMap || {};
        const newMap = { ...currentMap, [unitId]: num };

        // Calculate total generation to keep legacy field compliant
        const totalGen = Object.values(newMap).reduce((acc, val) => acc + val, 0);

        // Update both map and total
        onChange("generationMap", newMap);
        onChange("generation", totalGen);
    };

    const currentIndex = monthsList.findIndex(m => m.id === currentData.id);
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === monthsList.length - 1;

    const handlePrev = () => {
        if (!isFirst) onSelectMonth(monthsList[currentIndex - 1].id);
    };

    const handleNext = () => {
        if (!isLast) onSelectMonth(monthsList[currentIndex + 1].id);
    };

    return (
        <Card className="w-full h-fit flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-xl">
                        <Calendar className="w-5 h-5 text-blue-500" />
                        Período
                    </CardTitle>
                    <div className="flex gap-1">
                        <Button variant="outline" size="icon" onClick={handlePrev} disabled={isFirst} className="h-8 w-8">
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="icon" onClick={handleNext} disabled={isLast} className="h-8 w-8">
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Date Selection */}
                <div className="grid grid-cols-2 gap-2 mt-2">
                    <select
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-950"
                        value={currentData.month}
                        onChange={(e) => handleChange(e, 'month')}
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>{getMonthName(m)}</option>
                        ))}
                    </select>
                    <div className="flex gap-2">
                        <Input
                            type="number"
                            value={currentData.year}
                            onChange={(e) => handleChange(e, 'year')}
                            className="font-bold text-center"
                            placeholder="Ano"
                        />
                        <Button variant="destructive" size="icon" onClick={() => onRemoveMonth(currentData.id)} disabled={monthsList.length <= 1} className="h-10 w-10 shrink-0">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4 flex-1">

                {/* Toggles */}
                <div className="space-y-2">
                    {/* Pre-Solar Toggle */}
                    <div className="flex items-center space-x-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                        <input
                            type="checkbox"
                            id="isPreSolar"
                            checked={currentData.isPreSolar}
                            onChange={(e) => handleCheckbox(e, 'isPreSolar')}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <Label htmlFor="isPreSolar" className="cursor-pointer text-sm">
                            Antes da Instalação (Pré-Solar)?
                        </Label>
                    </div>
                </div>

                {!currentData.isPreSolar && (
                    <>
                        <div className="space-y-2 border-l-2 border-yellow-400 pl-3">
                            <Label className="text-slate-600 font-semibold mb-1 block">Geração (kWh)</Label>

                            {clientData.units && clientData.units.length > 0 ? (
                                clientData.units.map(unit => (
                                    <div key={unit.id} className="flex items-center justify-between gap-2 mb-2">
                                        <Label htmlFor={`gen-${unit.id}`} className="text-xs font-normal text-slate-500 w-1/3 truncate" title={unit.name}>
                                            {unit.name}
                                        </Label>
                                        <Input
                                            id={`gen-${unit.id}`}
                                            type="number"
                                            value={currentData.generationMap?.[unit.id] || ""}
                                            onChange={(e) => handleUnitGenerationChange(unit.id, e.target.value)}
                                            placeholder="0"
                                            className="h-8"
                                        />
                                    </div>
                                ))
                            ) : (
                                <Input
                                    id="generation"
                                    type="number"
                                    value={currentData.generation}
                                    onChange={(e) => handleChange(e, "generation")}
                                    placeholder="Ex: 500"
                                />
                            )}

                            {/* Read-only Total Display if multiple units */}
                            {clientData.units && clientData.units.length > 1 && (
                                <div className="text-right text-xs font-bold text-slate-400 mt-1">
                                    Total: {currentData.generation} kWh
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="injected">2. Energia Injetada (kWh)</Label>
                            <Input
                                id="injected"
                                type="number"
                                value={currentData.injected}
                                onChange={(e) => handleChange(e, "injected")}
                                placeholder="Ex: 300"
                            />
                        </div>
                    </>
                )}

                <hr className="border-slate-100" />

                {clientData.isGroupA ? (
                    <div className="space-y-3 animation-fade-in">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-purple-600 uppercase">Tarifa Horossazonal (Grupo A)</p>
                            <span className="text-[10px] bg-purple-100 text-purple-700 px-1 rounded">Global</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label htmlFor="consumedPonta" className="text-xs">Consumo Ponta (kWh)</Label>
                                <Input
                                    id="consumedPonta"
                                    type="number"
                                    value={currentData.consumedGridPonta || ""}
                                    onChange={(e) => handleChange(e, "consumedGridPonta")}
                                    className="h-8"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="tariffPonta" className="text-xs">Tarifa Ponta (R$)</Label>
                                <Input
                                    id="tariffPonta"
                                    type="number"
                                    step="0.01"
                                    value={currentData.tariffPonta || ""}
                                    onChange={(e) => handleChange(e, "tariffPonta")}
                                    className="h-8"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label htmlFor="consumedFP" className="text-xs">Consumo F. Ponta (kWh)</Label>
                                <Input
                                    id="consumedFP"
                                    type="number"
                                    value={currentData.consumedGridForaPonta || ""}
                                    onChange={(e) => handleChange(e, "consumedGridForaPonta")}
                                    className="h-8"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="tariffFP" className="text-xs">Tarifa F. Ponta (R$)</Label>
                                <Input
                                    id="tariffFP"
                                    type="number"
                                    step="0.01"
                                    value={currentData.tariffForaPonta || ""}
                                    onChange={(e) => handleChange(e, "tariffForaPonta")}
                                    className="h-8"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="demand" className="text-xs">Demanda Contratada/Total (R$)</Label>
                            <Input
                                id="demand"
                                type="number"
                                value={currentData.availabilityCost} // Reuse avail cost field for demand R$
                                onChange={(e) => handleChange(e, "availabilityCost")}
                                placeholder="Valor total da demanda em R$"
                                className="h-8"
                            />
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="space-y-2">
                            <Label htmlFor="consumedGrid">3. Consumo da Rede (kWh)</Label>
                            <Input
                                id="consumedGrid"
                                type="number"
                                value={currentData.consumedGrid}
                                onChange={(e) => handleChange(e, "consumedGrid")}
                                placeholder="Ex: 400"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="tariff">Tarifa (R$/kWh)</Label>
                                <Input
                                    id="tariff"
                                    type="number"
                                    step="0.01"
                                    value={currentData.tariff}
                                    onChange={(e) => handleChange(e, "tariff")}
                                    placeholder="Ex: 0.95"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="availabilityCost">Custo Disp. (R$)</Label>
                                <Input
                                    id="availabilityCost"
                                    type="number"
                                    value={currentData.availabilityCost}
                                    onChange={(e) => handleChange(e, "availabilityCost")}
                                    placeholder="Ex: 50"
                                />
                            </div>
                        </div>
                    </>
                )}

                <div className="pt-2 border-t border-slate-100">
                    <Button className="w-full bg-slate-800 hover:bg-slate-700" onClick={onAddMonth}>
                        <Plus className="mr-2 h-4 w-4" /> Adicionar Outro Mês
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
