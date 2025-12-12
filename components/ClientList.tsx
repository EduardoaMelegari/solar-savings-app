import React from "react";
// Since we don't have shadcn dialog installed via CLI, I'll build a custom simple modal/drawer overlay for simplicity and reliability.
import { SavedSimulation } from "@/types";
import { Trash2, FolderOpen, User, Calendar } from "lucide-react";
import { Button, Card, CardContent } from "@/components/ui";

interface ClientListProps {
    isOpen: boolean;
    onClose: () => void;
    savedSimulations: SavedSimulation[];
    onLoad: (sim: SavedSimulation) => void;
    onDelete: (id: string) => void;
}

export function ClientList({ isOpen, onClose, savedSimulations, onLoad, onDelete }: ClientListProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm transition-all" onClick={onClose}>
            <div
                className="h-full w-full max-w-sm bg-white shadow-xl p-6 flex flex-col"
                onClick={(e) => e.stopPropagation()} // Prevent close on content click
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <FolderOpen className="w-6 h-6 text-slate-900" />
                        Meus Clientes
                    </h2>
                    <Button variant="ghost" size="sm" onClick={onClose}>Fechar</Button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3">
                    {savedSimulations.length === 0 ? (
                        <div className="text-center text-slate-500 mt-10">
                            <p>Nenhum cliente salvo.</p>
                        </div>
                    ) : (
                        savedSimulations.map(sim => (
                            <Card key={sim.id} className="hover:border-slate-400 transition-colors cursor-pointer group" onClick={() => { onLoad(sim); onClose(); }}>
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                            <User className="w-4 h-4 text-slate-500" />
                                            {sim.clientData.name || "Sem Nome"}
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {new Date(sim.lastModified).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {sim.months.length} meses registrados
                                        </p>
                                    </div>
                                    <Button
                                        variant="destructive"
                                        size="icon"
                                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDelete(sim.id);
                                        }}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
