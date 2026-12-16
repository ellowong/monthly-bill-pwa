import { describe, expect, it } from "vitest";
import { parseVoiceBillInput } from "@/lib/voice-parser";

describe("parseVoiceBillInput", () => {
  it("parses English bill name and due day", () => {
    expect(parseVoiceBillInput("Electricity bill due 18th")).toEqual({
      name: "Electricity bill",
      dueDay: 18,
    });
    expect(parseVoiceBillInput("Water on the 5")).toEqual({
      name: "Water",
      dueDay: 5,
    });
    expect(parseVoiceBillInput("Internet 22nd")).toEqual({
      name: "Internet",
      dueDay: 22,
    });
  });

  it("parses Traditional Mandarin bill name and due day including Chinese numerals", () => {
    expect(parseVoiceBillInput("電費 每月18號")).toEqual({
      name: "電費",
      dueDay: 18,
    });
    expect(parseVoiceBillInput("水費 5日到期")).toEqual({
      name: "水費",
      dueDay: 5,
    });
    expect(parseVoiceBillInput("瓦斯費 二十二號")).toEqual({
      name: "瓦斯費",
      dueDay: 22,
    });
  });

  it("handles name-only speech gracefully", () => {
    expect(parseVoiceBillInput("Home Insurance")).toEqual({
      name: "Home Insurance",
      dueDay: null,
    });
  });
});
