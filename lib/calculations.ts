import { MonthlyData, SolarInputData, SolarResultData, AggregateResult } from "@/types";

export const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    }).format(value);
};

export const formatNumber = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 0,
    }).format(value);
};

export const calculateSolarSavings = (data: SolarInputData): SolarResultData => {
    // If Pre-Solar (implicitly handled by caller setting gen=0, but good to be safe)
    // Logic: 
    // 1. Calculate Autoconsumo (Generation - Injected). Min 0.
    // 2. Real Consumption = ConsumedGrid + Autoconsumo.
    // 3. Cost Without Solar = (Real Consumption * Tariff) + AvailabilityCost.
    // 4. Cost With Solar:
    //    - Net Consumption = ConsumedGrid - Injected (If credit system allows full net metering 1:1)
    //    - In Brazil GD I: 
    //      - You pay Availability Cost (Double Tax check? No, usually Availability is minimum)
    //      - You pay 'Fio B' on injected (Law 14.300) - For this MVP, let's stick to simpler Balance = Consumed - Injected.
    //      - Simplified: 
    //         Balance = ConsumedGrid - Injected.
    //         If Balance < 0, you pay Availability Cost (Minimum).
    //         If Balance > 0, you pay Availability Cost + (Balance * Tariff). (Actually, usually max(Availability, Balance*Tariff) ?)
    //         Let's stick to the prompt requirement: "Valor Com Solar = (Saldo ou Disp) * T"

    // Revised simple logic per previous session:
    // Saldo = Energia Consumida da Rede - Energia Injetada
    // If Saldo < 0 -> Use Custo de Disponibilidade?
    // Actually, usually: Pay for consumed from grid, get credits for injected.
    // Simplified Request: "Valor Com Solar" is what they pay NOW (Grid Consumption + Fees).

    // Implementation for Group A vs B:
    const generation = data.generation || 0;
    const injected = data.injected || 0;
    const autoconsumo = Math.max(0, generation - injected);

    let costWithoutSolar = 0;
    let costWithSolar = 0;
    let totalConsumption = 0;

    if (data.isGroupA) {
        // Group A Logic
        const consumPonta = data.consumedGridPonta || 0;
        const consumFP = data.consumedGridForaPonta || 0;
        const tarPonta = data.tariffPonta || 0;
        const tarFP = data.tariffForaPonta || 0;
        const demand = data.availabilityCost || 0; // Using this field as Demand Cost

        // 1. Cost Without Solar (Simulation)
        // Autoconsumo is mostly daytime, so we credit it to Fora Ponta.
        const realConsFP = consumFP + autoconsumo;
        const realConsPonta = consumPonta;
        costWithoutSolar = (realConsPonta * tarPonta) + (realConsFP * tarFP) + demand;

        totalConsumption = realConsFP + realConsPonta;

        // 2. Cost With Solar (Net Metering Logic)
        // Rule: Injected energy offsets Fora Ponta first.
        // If surplus, offset Ponta using ratio 1.55 (1 kWh Ponta = 1.55 kWh FP) -> Surplus FP / 1.55 = Ponta Credit
        const RATIO = 1.55;

        let billedFP = 0;
        let billedPonta = 0;
        let surplusFP = 0;
        let creditsUsed = 0;

        // Step A: Offset Fora Ponta
        const balanceFP = consumFP - injected;

        if (balanceFP >= 0) {
            // No surplus, pay for remaining FP
            billedFP = balanceFP;
            billedPonta = consumPonta; // Ponta untouched
        } else {
            // Surplus in FP!
            billedFP = 0;
            const surplusFP = Math.abs(balanceFP);

            // Step B: Convert Surplus to Peak Credits
            const creditsPonta = surplusFP / RATIO;

            // Step C: Offset Ponta
            const balancePonta = consumPonta - creditsPonta;

            if (balancePonta >= 0) {
                billedPonta = balancePonta;
            } else {
                billedPonta = 0; // Fully offset Ponta, remaining credits would store for next month (ignored in single month calc)
            }
        }

        costWithSolar = (billedPonta * tarPonta) + (billedFP * tarFP) + demand;

        return {
            autoconsumo,
            totalConsumption,
            costWithoutSolar,
            costWithSolar,
            savings: costWithoutSolar - costWithSolar,
            isProfit: (costWithoutSolar - costWithSolar) > 0,
            realConsFP,
            realConsPonta,
            billedPonta,
            billedFP,
            creditsGenerated: surplusFP > 0 ? surplusFP / RATIO : 0,
            creditsUsed: creditsUsed || 0,
            surplusFP: surplusFP || 0
        };

    } else {
        // Group B Logic (Standard)
        const consumedGrid = data.consumedGrid || 0;
        const tariff = data.tariff || 0;
        const availability = data.availabilityCost || 0;

        // Cost With Solar
        // Simplified: They pay for what they consumed from grid + avail.
        // Actually, if they inject, they might pay less, but the user inputs "Energia Consumida da Rede" which is usually what remains after net metering in some views, OR it's the total flow in.
        // Prompt says: "Valor Com Solar" uses "Saldo = Energia Consumida - Injetada"

        const balance = consumedGrid - injected;

        // If balance is positive, they pay balance * tariff.
        // They always pay at least availability cost.
        // So Math.max(AvailabilityCost, Balance * Tariff) ? 
        // Or (Balance * Tariff) + Availability? Usually Availability is in kWh (30/50/100). 
        // Let's assume 'availabilityCost' input is already in R$.

        // Logic used in prev steps: 
        // If Balance <= 0, Cost = AvailabilityCost.
        // If Balance > 0, Cost = (Balance * Tariff) ? Wait, if consumed 400, inj 300, balance 100. Pay 100*T.
        // If Consumed 400, Inj 500, Balance -100. Pay Availability.

        const energyCost = Math.max(0, balance) * tariff;
        // We assume availability cost is the minimum bill.
        costWithSolar = Math.max(availability, energyCost);

        // Wait, usually verify if (Available in R$) > EnergyCost.
        // Let's stick to: "If EnergyCost < Availability, Pay Availability. Else Pay EnergyCost".

        // Cost Without Solar
        // Real Consumption = ConsumedGrid + Autoconsumo (Total energy used by house)
        totalConsumption = consumedGrid + autoconsumo;

        // Without solar, they would pull ALL of that from grid.
        // Cost = RealConsumption * Tariff.
        // (Ignoring availability here because usually Total * Tariff > Availability)
        costWithoutSolar = totalConsumption * tariff;

        // Edge case: If consumption is very low, apply min cost?
        if (costWithoutSolar < availability) costWithoutSolar = availability;
    }

    const savings = costWithoutSolar - costWithSolar;

    return {
        autoconsumo,
        totalConsumption,
        costWithoutSolar,
        costWithSolar,
        savings,
        isProfit: savings > 0
    };
};

export const calculateAggregate = (months: MonthlyData[]): AggregateResult => {
    let totalSavings = 0;
    let totalGeneration = 0;
    let totalRealConsumption = 0;
    let totalCostWithoutSolar = 0;
    let totalCostWithSolar = 0;

    months.forEach(m => {
        // Pre-Solar Handling: 
        // If pre-solar, generation/injected should be treated as 0 logic-wise.
        const calcData = m.isPreSolar ? { ...m, generation: 0, injected: 0 } : m;
        const res = calculateSolarSavings(calcData);

        totalSavings += res.savings;
        totalGeneration += (m.isPreSolar ? 0 : m.generation);
        totalRealConsumption += res.totalConsumption;
        totalCostWithoutSolar += res.costWithoutSolar;
        totalCostWithSolar += res.costWithSolar;
    });

    return {
        totalSavings,
        totalGeneration,
        totalRealConsumption,
        totalCostWithoutSolar,
        totalCostWithSolar
    };
};
