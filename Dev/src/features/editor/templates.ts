// @module: easyreadstudio.features.editor.templates
// @purpose: Built-in starter Easy-Read booklet templates for immediate offline authoring.
// @depends-on: easyreadstudio.core.types
// @exports: STARTER_TEMPLATES, createDefaultDocument

import type { EasyReadDocument } from "../../core/types";

export const STARTER_TEMPLATES: readonly { id: string; name: string; doc: EasyReadDocument }[] = [
  {
    id: "clinic-visit",
    name: "Community Clinic Visit Guide",
    doc: {
      schemaVersion: 1,
      title: "How to Visit the Community Clinic",
      subtitle: "An Easy-Read guide for your appointment day.",
      organization: "Neighborhood Health Center",
      updatedAtIso: "2026-12-04T00:00:00.000Z",
      blocks: [
        {
          id: "blk-1",
          heading: "1. Check your appointment date",
          bodyText: "Look at your card for the date and time.\nArrive 10 minutes early.",
          pictogramId: "calendar-day",
          altText: "Calendar showing an appointment day"
        },
        {
          id: "blk-2",
          heading: "2. Bring your forms",
          bodyText: "Bring a photo ID if you have one.\nBring a list of medicines you take.",
          pictogramId: "document-page",
          altText: "Paper form with three lines"
        },
        {
          id: "blk-3",
          heading: "3. Ask for help anytime",
          bodyText:
            "Tell the front desk if you need large print or a quiet room.\nOur staff are happy to help.",
          pictogramId: "people-help",
          altText: "Two people standing together ready to help"
        }
      ]
    }
  },
  {
    id: "repair-cafe",
    name: "Neighborhood Repair Event",
    doc: {
      schemaVersion: 1,
      title: "Free Neighborhood Repair Day",
      subtitle: "Bring broken household items and learn how to fix them.",
      organization: "City Tool Library",
      updatedAtIso: "2026-12-04T00:00:00.000Z",
      blocks: [
        {
          id: "blk-r1",
          heading: "1. It is free to join",
          bodyText: "You do not pay to enter.\nSpare parts are free when we have them.",
          pictogramId: "money-free",
          altText: "Circle showing zero dollars free entry"
        },
        {
          id: "blk-r2",
          heading: "2. Take the Green Bus",
          bodyText: "Take Bus 12 to Oak Street.\nThe hall is across from the library.",
          pictogramId: "bus-transit",
          altText: "City bus icon"
        },
        {
          id: "blk-r3",
          heading: "3. Fix items with a volunteer",
          bodyText:
            "Sit with a volunteer at a repair table.\nWe fix toasters, lamps, and torn coats.",
          pictogramId: "tools-repair",
          altText: "Wrench tool icon"
        }
      ]
    }
  }
];

export function createDefaultDocument(): EasyReadDocument {
  return structuredClone(STARTER_TEMPLATES[0]!.doc);
}
