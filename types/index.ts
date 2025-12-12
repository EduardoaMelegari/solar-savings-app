export interface SolarInputData {
  generation: number; // Geração do Inversor (kWh)
  injected: number; // Energia Injetada na Rede (kWh)
  consumedGrid: number; // Energia Consumida da Rede (Grupo B / Total) (kWh)
  tariff: number; // Tarifa de Energia (R$/kWh)
  availabilityCost: number; // Custo de Disponibilidade/Mínimo (R$) (Used as Demand Cost for Grp A)

  // Grupo A Specifics
  // isGroupA boolean is now on ClientData, but we keep it here optional for calculation interface compatibility if needed, 
  // or we remove it and pass separately. Let's keep it indexable but optional.
  isGroupA?: boolean;
  consumedGridPonta?: number; // Consumo Ponta
  consumedGridForaPonta?: number; // Consumo Fora Ponta
  tariffPonta?: number; // Tarifa Ponta
  tariffForaPonta?: number; // Tarifa Fora Ponta

  // Multi-Plant Support
  generationMap?: Record<string, number>; // ID -> kWh
}

export interface MonthlyData extends SolarInputData {
  id: string;
  month: number;
  year: number;
  isPreSolar: boolean;
}

// Helper to get display name "Jan/2024"
export const getMonthName = (month: number) => {
  const names = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  return names[month - 1] || "";
};

export interface GenerationUnit {
  id: string;
  name: string;
}

export interface ClientData {
  name: string;
  address: string;
  uc: string; // Unidade Consumidora
  isGroupA: boolean;
  units: GenerationUnit[];
}

export interface SavedSimulation {
  id: string; // Unique ID for storage
  clientData: ClientData;
  months: MonthlyData[];
  lastModified: number;
}

export interface SolarResultData {
  autoconsumo: number;
  totalConsumption: number;
  costWithoutSolar: number;
  costWithSolar: number;
  savings: number;
  isProfit: boolean;
  // Breakdown for Group A
  realConsPonta?: number;
  realConsFP?: number;
  // Technical Details
  billedPonta?: number;
  billedFP?: number;
  surplusFP?: number;
  creditsGenerated?: number;
  creditsUsed?: number;
}

export interface AggregateResult {
  totalSavings: number;
  totalGeneration: number;
  totalRealConsumption: number;
  totalCostWithoutSolar: number;
  totalCostWithSolar: number;
}
