// @module: easyreadstudio.tests.pack_and_aria
// @purpose: Unit tests for symbol pack JSON import safety, attribution formatting, and aria-live debouncing.
// @depends-on: vitest, easyreadstudio.features.pictograms.packImport, easyreadstudio.features.pictograms.catalog, easyreadstudio.features.editor.ariaAnnouncer
// @exports: none

import { afterEach, describe, expect, it, vi } from "vitest";
import { createDebouncedAnnouncer } from "../src/features/editor/ariaAnnouncer";
import { collectAttributions, getPictogramById } from "../src/features/pictograms/catalog";
import { parsePictogramPackJson } from "../src/features/pictograms/packImport";

describe("Pictogram pack import and aria-live debouncer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("parses valid open symbol packs and propagates CC-BY attributions", () => {
    const raw = JSON.stringify({
      packName: "OpenMoji Health Subset",
      attribution: "OpenMoji Authors",
      license: "CC-BY-SA-4.0",
      items: [
        {
          id: "om-pill",
          label: "Medicine Pill",
          category: "Health",
          svgMarkup: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20"/></svg>'
        }
      ]
    });
    const items = parsePictogramPackJson(raw);
    expect(items).toHaveLength(1);
    expect(getPictogramById("om-pill", items).label).toBe("Medicine Pill");

    const attrs = collectAttributions(
      [
        {
          id: "b1",
          heading: "Take pill",
          bodyText: "Take one pill.",
          pictogramId: "om-pill",
          altText: "Pill symbol"
        }
      ],
      items
    );
    expect(attrs).toContain("OpenMoji Authors (CC-BY-SA-4.0)");
  });

  it("rejects SVG packs containing script or event-handler payloads", () => {
    const unsafe = JSON.stringify({
      items: [
        {
          id: "bad-1",
          label: "Bad",
          svgMarkup: '<svg onload="alert(1)"><script>alert(1)</script></svg>'
        }
      ]
    });
    expect(() => parsePictogramPackJson(unsafe)).toThrow();
  });

  it("coalesces rapid debounced aria-live updates without dropping the final message", () => {
    vi.useFakeTimers();
    const target = { textContent: "" } as unknown as HTMLElement;
    const announcer = createDebouncedAnnouncer(() => target, 300);

    announcer.announceDebounced("Score 80/100");
    announcer.announceDebounced("Score 85/100");
    announcer.announceDebounced("Score 100/100");
    expect(target.textContent).toBe("");

    vi.advanceTimersByTime(320);
    expect(target.textContent).toBe("Score 100/100");

    announcer.announceImmediate("Saved JSON");
    expect(target.textContent).toBe("Saved JSON");
  });
});
