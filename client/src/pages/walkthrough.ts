export type Mode = "aerobic" | "lactate" | "ethanol";

export type WalkthroughStep = {
  title: string;
  text: string;
  mode: Mode;
  oxygen: boolean;
  autoPlay?: boolean;
};

export const walkthroughSteps: WalkthroughStep[] = [
  { title: "Glycolysis: Investment Phase", text: "In the cytoplasm, glucose (6C) is phosphorylated using 2 ATP → 2 ADP + Pi, forming phosphorylated hexose bisphosphate (6C).", mode: "aerobic", oxygen: true },
  { title: "Glycolysis: Payoff Phase", text: "Hexose bisphosphate splits into two triose phosphate (3C) molecules. Each is oxidized, reducing NAD⁺ → NADH, and dephosphorylated to make ATP — net gain per glucose: 2 ATP, 2 NADH and 2 pyruvate (3C).", mode: "aerobic", oxygen: true },
  { title: "Link Reaction (HL)", text: "Each pyruvate (3C) is actively transported into the mitochondrial matrix. It is decarboxylated (−CO₂) and oxidized (NAD⁺ → NADH); coenzyme A attaches to form acetyl-CoA (2C). Two turns happen per glucose.", mode: "aerobic", oxygen: true },
  { title: "Krebs Cycle — Clockwise Flow (HL)", text: "Acetyl-CoA (2C) joins oxaloacetate (4C) → citrate (6C). Clockwise: two decarboxylations release 2 CO₂ and reduce 2 NAD⁺, one step makes 1 ATP, and oxidation reduces FAD → FADH₂ and NAD⁺ → NADH to regenerate oxaloacetate. Per glucose (2 turns): 4 CO₂, 6 NADH, 2 FADH₂, 2 ATP.", mode: "aerobic", oxygen: true },
  { title: "Electron Transport Chain (HL)", text: "NADH docks at Complex I and FADH₂ at Complex II. Electrons flow I → CoQ → III → cytochrome c → IV, pumping H⁺ from the matrix into the intermembrane space at Complexes I, III and IV.", mode: "aerobic", oxygen: true },
  { title: "Chemiosmosis & ATP Synthase (HL)", text: "At Complex IV, O₂ accepts electrons and matrix protons (½O₂ + 2e⁻ + 2H⁺ → H₂O). H⁺ ions rush back through ATP synthase's rotating turbine, driving ADP + Pi → ATP in the matrix.", mode: "aerobic", oxygen: true },
  { title: "Anaerobic Fermentation (SL & HL)", text: "With no O₂, pyruvate stays in the cytoplasm and regenerates NAD⁺ so glycolysis can continue. Humans: pyruvate + NADH → lactate + NAD⁺ (no CO₂). Yeast/plants: pyruvate + NADH → ethanol + CO₂ + NAD⁺. Net gain is only 2 ATP per glucose.", mode: "lactate", oxygen: false },
  { title: "O₂ OFF Diagnostic Test", text: "Oxygen is removed. Electrons back up along Complexes I–IV, H⁺ pumping and ATP synthase stop, NAD⁺/FAD run out, and the Link reaction and Krebs cycle stall — only anaerobic glycolysis remains. Watch the pools respond.", mode: "aerobic", oxygen: false, autoPlay: true },
];

export function getWalkthroughStep(requestedIndex: number) {
  const index = Math.max(0, Math.min(walkthroughSteps.length - 1, requestedIndex));
  return { index, ...walkthroughSteps[index] };
}
