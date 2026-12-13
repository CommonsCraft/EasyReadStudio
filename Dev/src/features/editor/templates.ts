// @module: easyreadstudio.features.editor.templates
// @purpose: Built-in starter Easy-Read booklet templates and glossaries for offline community authoring.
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
      updatedAtIso: "2026-12-13T00:00:00.000Z",
      glossary: [
        {
          id: "gls-c1",
          term: "Co-pay",
          plainDefinition: "A small fee you pay at the front desk during a visit."
        },
        {
          id: "gls-c2",
          term: "Referral",
          plainDefinition: "A note from your doctor asking another clinic to see you."
        }
      ],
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
      updatedAtIso: "2026-12-13T00:00:00.000Z",
      glossary: [
        {
          id: "gls-r1",
          term: "Spare Part",
          plainDefinition: "An extra plug, switch, or screw used to fix a broken item."
        }
      ],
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
  },
  {
    id: "tenant-rights",
    name: "Tenant Repair Request Guide",
    doc: {
      schemaVersion: 1,
      title: "How to Ask for Home Repairs",
      subtitle: "Simple steps when something breaks in your rented home.",
      organization: "Community Housing Desk",
      updatedAtIso: "2026-12-13T00:00:00.000Z",
      glossary: [
        {
          id: "gls-t1",
          term: "Lease",
          plainDefinition: "A written paper listing the rent and rules for your home."
        },
        {
          id: "gls-t2",
          term: "Landlord",
          plainDefinition: "The person or company that owns the home you rent."
        }
      ],
      blocks: [
        {
          id: "blk-t1",
          heading: "1. Write down the problem",
          bodyText: "Take a clear photo of the leak or broken lock.\nWrite down today's date.",
          pictogramId: "home-door",
          altText: "House door icon representing rented home"
        },
        {
          id: "blk-t2",
          heading: "2. Send a written notice",
          bodyText: "Send a short letter or email to your landlord.\nKeep one copy for yourself.",
          pictogramId: "document-page",
          altText: "Paper letter icon"
        },
        {
          id: "blk-t3",
          heading: "3. Track repair dates",
          bodyText:
            "Write down every call and repair visit.\nAsk local legal aid if nothing changes.",
          pictogramId: "tools-repair",
          altText: "Wrench repair icon"
        }
      ]
    }
  },
  {
    id: "emergency-prep",
    name: "Home Emergency & Storm Kit",
    doc: {
      schemaVersion: 1,
      title: "Storm & Power Outage Kit",
      subtitle: "Keep these basic items together in one bag.",
      organization: "Neighborhood Safety Volunteers",
      updatedAtIso: "2026-12-13T00:00:00.000Z",
      glossary: [
        {
          id: "gls-e1",
          term: "Evacuation",
          plainDefinition: "Leaving your home right away to go to a safer place."
        },
        {
          id: "gls-e2",
          term: "Backup Power",
          plainDefinition: "A charged battery pack for phones during a power outage."
        }
      ],
      blocks: [
        {
          id: "blk-e1",
          heading: "1. Pack water and food",
          bodyText: "Store 3 days of clean drinking water.\nPack canned food that keeps well.",
          pictogramId: "warning-sign",
          altText: "Warning notice triangle icon"
        },
        {
          id: "blk-e2",
          heading: "2. Pack light and medicine",
          bodyText:
            "Keep a flashlight and extra batteries ready.\nPack a 7-day supply of medicine.",
          pictogramId: "clinic-cross",
          altText: "Medical cross health icon"
        },
        {
          id: "blk-e3",
          heading: "3. Plan a safe exit",
          bodyText: "Write down two family phone numbers.\nPick a safe spot to meet outside.",
          pictogramId: "phone-call",
          altText: "Phone contact icon"
        }
      ]
    }
  },
  {
    id: "voting-day",
    name: "Polling Place Step-by-Step Guide",
    doc: {
      schemaVersion: 1,
      title: "What to Expect at Your Polling Place",
      subtitle: "A calm guide to voting in person.",
      organization: "Civic Voter Access Group",
      updatedAtIso: "2026-12-13T00:00:00.000Z",
      glossary: [
        {
          id: "gls-v1",
          term: "Ballot",
          plainDefinition: "The paper or screen where you mark your voting choices."
        },
        {
          id: "gls-v2",
          term: "Provisional Ballot",
          plainDefinition: "A backup ballot you use if staff need to check your voter record."
        }
      ],
      blocks: [
        {
          id: "blk-v1",
          heading: "1. Check your polling place",
          bodyText:
            "Look up your voting address before election day.\nCheck what hours the doors open.",
          pictogramId: "calendar-day",
          altText: "Calendar election date icon"
        },
        {
          id: "blk-v2",
          heading: "2. Bring what you need",
          bodyText: "Check your local ID rules.\nBring a printed list of your choices.",
          pictogramId: "document-page",
          altText: "Paper voter checklist icon"
        },
        {
          id: "blk-v3",
          heading: "3. Ask poll workers for help",
          bodyText: "You can ask for a large-print ballot or a quiet booth.\nTake your time.",
          pictogramId: "people-help",
          altText: "Two people standing ready to help"
        }
      ]
    }
  }
];

export function createDefaultDocument(): EasyReadDocument {
  return structuredClone(STARTER_TEMPLATES[0]!.doc);
}
