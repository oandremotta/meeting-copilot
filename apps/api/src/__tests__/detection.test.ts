import { describe, it, expect } from "vitest";
import { detectItems } from "@meeting-copilot/shared";

describe("detectItems", () => {
  it("should detect decisions in Portuguese", () => {
    const text = "Decidimos que vamos usar a nova abordagem";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "decision")).toBe(true);
  });

  it("should detect decisions in English", () => {
    const text = "We decided to use the new approach";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "decision")).toBe(true);
  });

  it("should detect action items in Portuguese", () => {
    const text = "João vai implementar o módulo de autenticação";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "action")).toBe(true);
  });

  it("should detect action items in English", () => {
    const text = "John will implement the authentication module";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "action")).toBe(true);
  });

  it("should detect deadlines", () => {
    const text = "O prazo para entrega é até 15/12";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "deadline")).toBe(true);
  });

  it("should detect assignees", () => {
    const text = "Responsável: Maria Silva";
    const items = detectItems(text);

    expect(items.some((i) => i.type === "assignee")).toBe(true);
  });

  it("should return empty array for unrelated text", () => {
    const text = "O tempo está bom hoje";
    const items = detectItems(text);

    expect(items.length).toBe(0);
  });
});
