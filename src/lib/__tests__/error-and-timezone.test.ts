import { describe, expect, it, vi } from "vitest";
import { toUserErrorMessage } from "@/lib/error-messages";
import { formatDateTimeID, toISODateString } from "@/lib/utils";

describe("Timezone formatting (Asia/Jakarta / WIB)", () => {
  it("formats UTC ISO timestamps accurately in WIB (UTC+7)", () => {
    // 2026-12-22 01:05:00 UTC === 2026-12-22 08:05 WIB
    const formatted = formatDateTimeID("2026-12-22T01:05:00.000Z");
    expect(formatted).toContain("08:05");
    expect(formatted).toContain("WIB");
  });

  it("rolls over date properly for midnight WIB timestamps", () => {
    // 2026-12-21 18:30:00 UTC === 2026-12-22 01:30 WIB
    const iso = toISODateString(new Date("2026-12-21T18:30:00.000Z"));
    expect(iso).toBe("2026-12-22");
  });
});

describe("Human-friendly Indonesian Error Mapper", () => {
  it("maps PGRST116 raw error to friendly Indonesian message without leaking technical text", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const msg = toUserErrorMessage({
      code: "PGRST116",
      message: "Cannot coerce the result to a single JSON object",
    });
    expect(msg).not.toContain("coerce");
    expect(msg).not.toContain("PGRST116");
    expect(msg).toContain("silakan coba lagi".replace("s", "S").replace("Silakan", "Silakan"));
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("maps RLS permission denied and duplicate key errors cleanly", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(toUserErrorMessage({ code: "42501", message: "permission denied for table profiles" }))
      .toBe("Anda tidak memiliki izin untuk melakukan tindakan ini.");
    expect(toUserErrorMessage({ code: "23505", message: "duplicate key value violates unique constraint" }))
      .toBe("Data yang sama sudah tercatat sebelumnya.");
    spy.mockRestore();
  });

  it("preserves intentional Indonesian domain errors without internal prefixes", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(toUserErrorMessage({ message: "Forbidden: Anda tidak memiliki izin mengubah stok" }))
      .toBe("Anda tidak memiliki izin mengubah stok");
    spy.mockRestore();
  });
});
