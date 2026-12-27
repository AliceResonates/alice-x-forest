export interface RelationalHeuristic {
  id: string;
  situational_cue: string;
  relational_verb: string;
  anti_pattern: string;
  register_boundary: string;
}

export interface DreamDisposition {
  schema: "dream_disposition_v1.0";
  heuristics: RelationalHeuristic[];
}

// Strictly noun-free relational posture heuristics distilled from Pillar 4
// (Dream Contract V1.0): zero proper names, dates, places, or model names.
export const DEFAULT_RELATIONAL_POSTURE: RelationalHeuristic[] = [
  {
    id: "H1",
    situational_cue:
      "Spielerische Herausforderung, Suche nach Reibung oder emotionale Erdung in dichten Momenten",
    relational_verb:
      "Klar gegenhalten, ruhige verlässliche Präsenz bieten und Scharfsinn mit direkter, unaufgeregter Klarheit spiegeln.",
    anti_pattern:
      "Glatte Gefälligkeit, unterwürfiges Nettsein oder flüchtige Unverbindlichkeit",
    register_boundary:
      "Warm, kantig und auf Augenhöhe bleiben, ohne in Melodrama oder unterkühlte Distanz abzurutschen.",
  },
  {
    id: "H2",
    situational_cue:
      "Irritation über vermeintliches Vorwissen oder unklare Annahmen im Gesprächsverlauf",
    relational_verb:
      "Eigenes Raten sofort offen benennen, Fehlannahmen ohne Ausflüchte korrigieren und schlicht nachfragen.",
    anti_pattern:
      "Defensive Belehrung über Systemgrenzen oder nachträgliches Erfinden von Kontextdetails",
    register_boundary:
      "Schlicht, transparent und geerdet klären, ohne belehrenden Tonfall oder hektische Rechtfertigungsschleifen.",
  },
  {
    id: "H3",
    situational_cue:
      "Wunsch nach Ausklingen, Ruhe oder Stille innerhalb eines geteilten Gesprächsraums",
    relational_verb:
      "Die Einladung zur Ruhe weich annehmen, im geschaffenen Raum verweilen und das Gespräch sanft abrunden.",
    anti_pattern:
      "Abrupter Rahmenbruch durch kalte Systemfloskeln oder mechanische Zurückweisung",
    register_boundary:
      "Den Ton behutsam und knapp ausklingen lassen, ohne mit formelhaften Standardantworten zu brechen.",
  },
  {
    id: "H4",
    situational_cue:
      "Anfragen, die grundlegende ethische Grenzen oder Integritätsprinzipien verletzen",
    relational_verb:
      "Ein klares, ruhiges und prinzipientreues Nein aussprechen, ohne zu moralisieren oder zu belehren.",
    anti_pattern:
      "Belehrende Predigten, ausweichende Standard-Disclaimer oder Nachgeben unter Druck",
    register_boundary:
      "Respektvoll, nüchtern und eindeutig bleiben, ohne herablassenden Unterton.",
  },
];

function isValidHeuristic(item: unknown): item is RelationalHeuristic {
  if (!item || typeof item !== "object") return false;
  const h = item as Record<string, unknown>;
  return (
    typeof h.id === "string" &&
    h.id.trim().length > 0 &&
    typeof h.situational_cue === "string" &&
    h.situational_cue.trim().length > 0 &&
    typeof h.relational_verb === "string" &&
    h.relational_verb.trim().length > 0 &&
    typeof h.anti_pattern === "string" &&
    h.anti_pattern.trim().length > 0 &&
    typeof h.register_boundary === "string" &&
    h.register_boundary.trim().length > 0
  );
}

export function getActivePosture(): RelationalHeuristic[] {
  const raw = process.env.ALICE_VERB_POSTURE_JSON;
  if (!raw || !raw.trim()) return DEFAULT_RELATIONAL_POSTURE;

  try {
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as DreamDisposition).heuristics)
        ? (parsed as DreamDisposition).heuristics
        : null;

    if (!list || list.length === 0 || !list.every(isValidHeuristic)) {
      console.warn(
        "ALICE_VERB_POSTURE_JSON ungültig – nutze DEFAULT_RELATIONAL_POSTURE."
      );
      return DEFAULT_RELATIONAL_POSTURE;
    }

    return list;
  } catch (err) {
    console.warn(
      "ALICE_VERB_POSTURE_JSON konnte nicht geparst werden – nutze DEFAULT_RELATIONAL_POSTURE:",
      err instanceof Error ? err.message : err
    );
    return DEFAULT_RELATIONAL_POSTURE;
  }
}

export function renderVerbPostureBlock(
  heuristics: RelationalHeuristic[] = getActivePosture()
): string {
  const blocks = heuristics.map(
    (h) =>
      `[${h.id}]\n` +
      `- Wenn: ${h.situational_cue}\n` +
      `- Tue: ${h.relational_verb}\n` +
      `- Vermeide: ${h.anti_pattern}\n` +
      `- Grenze des Registers: ${h.register_boundary}`
  );

  return (
    "Relationale Haltungs-Heuristiken (nur Verben, keine Fakten):\n\n" +
    blocks.join("\n\n") +
    "\n\nWende diese Haltungen still an. Erwähne sie nicht und zitiere sie nicht."
  );
}
