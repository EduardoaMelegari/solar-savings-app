import { calculateSolarSavings } from "../lib/calculations";
import { SolarInputData } from "../types";

const testCases = [
    {
        name: "Standard Case",
        input: {
            generation: 500,
            injected: 300,
            consumedGrid: 400,
            tariff: 1.0,
            availabilityCost: 50,
        },
        expected: {
            autoconsumo: 200,
            totalConsumption: 600,
            costWithoutSolar: 600,
            costWithSolar: 150,
            savings: 450,
        },
    },
    {
        name: "Surplus Case (Generated > Consumed)",
        input: {
            generation: 1000,
            injected: 800,
            consumedGrid: 400,
            tariff: 1.0,
            availabilityCost: 50,
        },
        expected: {
            autoconsumo: 200,
            totalConsumption: 600,
            costWithoutSolar: 600,
            costWithSolar: 50, // Only availability cost
            savings: 550,
        },
    },
];

let allPassed = true;

testCases.forEach((tc) => {
    const result = calculateSolarSavings(tc.input);
    console.log(`Running Check: ${tc.name}`);
    let passed = true;

    Object.keys(tc.expected).forEach((key) => {
        const k = key as keyof typeof tc.expected;
        const actual = result[k];
        const expect = tc.expected[k];

        // Allow small float diff
        if (Math.abs(actual - expect) > 0.01) {
            console.error(`  [FAIL] ${key}: Expected ${expect}, Got ${actual}`);
            passed = false;
        }
    });

    if (passed) {
        console.log("  [PASS]");
    } else {
        allPassed = false;
    }
});

if (!allPassed) {
    process.exit(1);
} else {
    console.log("All tests passed!");
}
