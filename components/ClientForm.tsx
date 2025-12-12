import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { Input, Label } from "@/components/ui";
import { ClientData, GenerationUnit } from "@/types";
import { User, ChevronDown, ChevronUp, Factory, Zap, Plus, X } from "lucide-react";

interface ClientFormProps {
    data: ClientData;
    onChange: (key: keyof ClientData, value: string | boolean | GenerationUnit[]) => void;
}

export function ClientForm({ data, onChange }: ClientFormProps) {
    const [isOpen, setIsOpen] = useState(true);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, key: keyof ClientData) => {
        onChange(key, e.target.value);
    };

    const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange("isGroupA", e.target.checked);
    };

    const handleAddUnit = () => {
        const newUnit: GenerationUnit = {
            id: crypto.randomUUID(),
            name: `Inversor ${data.units.length + 1}`
        };
        onChange("units", [...data.units, newUnit]);
    };

    const handleRemoveUnit = (id: string) => {
        if (data.units.length <= 1) {
            alert("É necessário ter pelo menos uma planta de geração.");
            return;
        }
        onChange("units", data.units.filter(u => u.id !== id));
    };

    const handleUnitNameChange = (id: string, name: string) => {
        const newUnits = data.units.map(u => u.id === id ? { ...u, name } : u);
        onChange("units", newUnits);
    };

    return (
        <Card className="w-full h-fit mb-4 border-slate-200">
            <CardHeader className="pb-3 cursor-pointer hover:bg-slate-50 transition-colors rounded-t-lg" onClick={() => setIsOpen(!isOpen)}>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <User className="w-4 h-4 text-slate-500" />
                        Dados do Cliente
                    </CardTitle>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
            </CardHeader>

            {isOpen && (
                <CardContent className="space-y-3 pt-0">
                    <div className="space-y-1.5">
                        <Label htmlFor="clientName" className="text-xs">Nome do Cliente</Label>
                        <Input
                            id="clientName"
                            value={data.name}
                            onChange={(e) => handleChange(e, "name")}
                            placeholder="Ex: João Silva"
                            className="h-8 text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="clientAddress" className="text-xs">Endereço</Label>
                        <Input
                            id="clientAddress"
                            value={data.address}
                            onChange={(e) => handleChange(e, "address")}
                            placeholder="Ex: Rua das Flores, 123"
                            className="h-8 text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="clientUC" className="text-xs">Nº da UC</Label>
                        <Input
                            id="clientUC"
                            value={data.uc}
                            onChange={(e) => handleChange(e, "uc")}
                            placeholder="Ex: 12345678"
                            className="h-8 text-sm"
                        />
                    </div>

                    {/* Global Group A Toggle */}
                    <div className="flex items-center space-x-2 bg-purple-50 p-3 rounded-md border border-purple-200">
                        <input
                            type="checkbox"
                            id="isGroupA_global"
                            checked={data.isGroupA || false}
                            onChange={handleCheckbox}
                            className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                        />
                        <Label htmlFor="isGroupA_global" className="cursor-pointer text-sm font-medium text-purple-900 flex items-center gap-1">
                            <Factory className="w-3 h-3" />
                            Cliente Grupo A (Alta Tensão)
                        </Label>
                    </div>

                    {/* Units Management */}
                    <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                            <Label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                                <Zap className="w-3 h-3 text-yellow-500" />
                                Plantas de Geração
                            </Label>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={handleAddUnit}>
                                <Plus className="w-4 h-4" />
                            </Button>
                        </div>
                        <div className="space-y-2">
                            {data.units.map((unit, index) => (
                                <div key={unit.id} className="flex gap-1 items-center">
                                    <div className="flex-1">
                                        <Input
                                            value={unit.name}
                                            onChange={(e) => handleUnitNameChange(unit.id, e.target.value)}
                                            className="h-7 text-xs"
                                            placeholder={`Inversor ${index + 1}`}
                                        />
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-slate-400 hover:text-red-500"
                                        onClick={() => handleRemoveUnit(unit.id)}
                                        disabled={data.units.length <= 1}
                                    >
                                        <X className="w-3 h-3" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>

                </CardContent>
            )}
        </Card>
    );
}
