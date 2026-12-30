import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

describe("cn (tailwind-merge with the PelviSaathi type scale)", () => {
  it("keeps a text colour alongside a custom font-size class", () => {
    expect(cn("text-white", "text-body")).toBe("text-white text-body");
    expect(cn("text-body", "text-lead")).toBe("text-lead");
  });

  it("primary and secondary buttons keep white text (contrast ≥ 4.5:1)", () => {
    expect(buttonVariants({ variant: "default", size: "lg" })).toContain("text-white");
    expect(buttonVariants({ variant: "secondary" })).toContain("text-white");
  });
});
