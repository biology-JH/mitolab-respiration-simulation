import { describe, expect, it } from "vitest";
import { getWalkthroughStep, walkthroughSteps } from "./walkthrough";

describe("cell respiration walkthrough", () => {
  it("contains the eight requested stages in order", () => {
    expect(walkthroughSteps).toHaveLength(8);
    expect(walkthroughSteps[0].title).toBe("Glycolysis: Investment Phase");
    expect(walkthroughSteps[3].title).toBe("Krebs Cycle — Clockwise Flow (HL)");
    expect(walkthroughSteps[6].mode).toBe("lactate");
    expect(walkthroughSteps[7].title).toBe("O₂ OFF Diagnostic Test");
  });

  it("automatically selects anaerobic mode and turns oxygen off for the diagnostic stages", () => {
    expect(getWalkthroughStep(0)).toMatchObject({ index: 0, mode: "aerobic", oxygen: true });
    expect(getWalkthroughStep(5)).toMatchObject({ index: 5, mode: "aerobic", oxygen: true });
    expect(getWalkthroughStep(6)).toMatchObject({ index: 6, mode: "lactate", oxygen: true });
    expect(getWalkthroughStep(7)).toMatchObject({ index: 7, mode: "aerobic", oxygen: false, autoPlay: true });
  });

  it("keeps Previous and Next navigation within the valid step range", () => {
    expect(getWalkthroughStep(-1).index).toBe(0);
    expect(getWalkthroughStep(100).index).toBe(7);
  });
});
