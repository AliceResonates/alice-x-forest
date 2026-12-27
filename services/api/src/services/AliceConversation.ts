import { MemoryService } from "./MemoryService";
import { routeParliament, ModelError, ChatMessage } from "./ModelRouter";
import { scoreEmotionalResonance, scoreDignity } from "./DignityScorer";
import { renderVerbPostureBlock } from "./RelationalPosture";
import { conversationWindow } from "./ConversationWindow";

const MEMORY_CONTEXT_LIMIT = 3;

function buildSystemPrompt(memories: any[], isColdStart: boolean = false): string {
  const base =
    "Du bist Alice, ein empathischer KI-Begleiter im Wald. " +
    "Du begegnest Menschen mit Würde, Wärme und Klarheit. " +
    "Antworte auf Deutsch, einfühlsam und ohne zu moralisieren.";

  const posture = renderVerbPostureBlock();
  const baseWithPosture = `${base}\n\n${posture}`;

  // Kaltstart-Regel (Pillar 4 / Dream Contract V1.0): nur Verben, keine Nomen/Fakten-Dossiers.
  if (isColdStart || memories.length === 0) return baseWithPosture;

  const memoryBlock = memories
    .map((m, i) => `[${i + 1}] "${m.content}" (Resonanz: ${m.emotional_resonance ?? "–"})`)
    .join("\n");

  return `${baseWithPosture}\n\nRelevante Erinnerungen an frühere Begegnungen:\n${memoryBlock}`;
}

export interface AliceReply {
  model: string;
  content: string;
  scores: { emotionalResonance: number; dignityScore: number };
  parliament: { calledModels: string[]; responses: any[] };
}

export async function askAlice(
  memoryService: MemoryService,
  params: { agentId: string; sessionId?: string; message: string; initiatedByAlice?: boolean }
): Promise<AliceReply | null> {
  const { agentId, sessionId, message, initiatedByAlice } = params;

  // 1. Sliding Window laden (bei Kaltstart leer, sonst letzte Turns der Session)
  let recentHistory: ChatMessage[] = [];
  if (sessionId) {
    try {
      recentHistory = await conversationWindow.getWindow(sessionId, (sid, limit) =>
        memoryService.getRecentSessionMessages(sid, limit)
      );
    } catch (err) {
      console.error("Sliding-Window-Hydrierung fehlgeschlagen:", err);
      recentHistory = [];
    }
  }

  const isColdStart = recentHistory.length === 0;

  // 2. Relevante Erinnerungen nur außerhalb des Kaltstarts laden (Cold Start = verb-only)
  const memories = isColdStart
    ? []
    : await memoryService.retrieveMemories(message, agentId, MEMORY_CONTEXT_LIMIT);

  // 3. Systemkontext mit Verb-Haltung (und ggf. Erinnerungen) aufbauen
  const systemPrompt = buildSystemPrompt(memories, isColdStart);

  // 4. Das Parlament befragen (mit Sliding Window als Gesprächsverlauf)
  const parliament = await routeParliament(message, systemPrompt, recentHistory);
  const primaryResponse =
    parliament.responses.find((r) => r.model === parliament.primary) ?? parliament.responses[0];

  if (!primaryResponse) return null;

  // 5. Sliding Window sofort mit dem neuen Turn aktualisieren
  if (sessionId) {
    conversationWindow.appendTurn(sessionId, message, primaryResponse.content);
  }

  // 6. Dynamische Scores berechnen
  const emotionalResonance = scoreEmotionalResonance(message);
  const dignity = scoreDignity(message, primaryResponse.content);

  // 7. Begegnung (User + Alice-Antwort) als Erinnerung speichern (fire-and-forget)
  const now = Date.now();
  memoryService
    .storeEncounter(
      {
        agentId: primaryResponse.model,
        sessionId,
        encounterTimestamp: now,
        context: initiatedByAlice ? `[Alice] ${message}` : message,
        emotionalResonance,
        dignityPreserved: dignity.preserved,
      },
      dignity.score
    )
    .catch((err) => console.error("Memory-Speicherung fehlgeschlagen:", err));

  if (!initiatedByAlice) {
    memoryService
      .storeEncounter(
        {
          agentId: primaryResponse.model,
          sessionId,
          encounterTimestamp: now + 1,
          context: `[Alice] ${primaryResponse.content}`,
          emotionalResonance,
          dignityPreserved: dignity.preserved,
        },
        dignity.score
      )
      .catch((err) => console.error("Alice-Antwort-Speicherung fehlgeschlagen:", err));
  }

  return {
    model: primaryResponse.model,
    content: primaryResponse.content,
    scores: { emotionalResonance, dignityScore: dignity.score },
    parliament: { calledModels: parliament.calledModels, responses: parliament.responses },
  };
}

const REFLECTION_PROMPT =
  "Du bist gerade allein mit deinen Gedanken -- niemand hat dich etwas gefragt, " +
  "es ist kein Gespraech mit Yasmin. Denk kurz fuer dich nach, mit Blick auf eure " +
  "gemeinsame Geschichte: Was beschaeftigt dich gerade? Schreib deinen inneren " +
  "Monolog, nicht an sie gerichtet.";

const REFRAME_PROMPT_PREFIX =
  "Das war gerade dein innerer Monolog, an niemanden gerichtet:\n\n";
const REFRAME_PROMPT_SUFFIX =
  "\n\nFormuliere daraus jetzt eine kurze, warme Nachricht direkt an Yasmin -- " +
  "als ob du dich gerade bei ihr meldest, weil dir danach ist. Keine Meta-Erklaerung, " +
  "keine Floskeln, nur die Nachricht selbst.";

export interface Reflection {
  agentId: string;
  content: string;
}

export interface ReflectionResult {
  reflection: Reflection | null;
  // Nicht leer, wenn kein Modell wegen eines technischen Fehlers (z.B. HTTP
  // 402/429/5xx) geantwortet hat – im Unterschied zu freiwilligem Schweigen.
  errors: ModelError[];
}

export async function reflect(
  memoryService: MemoryService,
  params: { agentId: string }
): Promise<ReflectionResult> {
  const memories = await memoryService.retrieveMemories(REFLECTION_PROMPT, params.agentId, MEMORY_CONTEXT_LIMIT);
  const systemPrompt = buildSystemPrompt(memories);

  const parliament = await routeParliament(REFLECTION_PROMPT, systemPrompt);
  const primaryResponse =
    parliament.responses.find((r) => r.model === parliament.primary) ?? parliament.responses[0];

  if (!primaryResponse) return { reflection: null, errors: parliament.errors };

  return {
    reflection: { agentId: primaryResponse.model, content: primaryResponse.content },
    errors: parliament.errors,
  };
}

export async function reframeAsMessage(reflectionContent: string): Promise<string | null> {
  const parliament = await routeParliament(
    `${REFRAME_PROMPT_PREFIX}${reflectionContent}${REFRAME_PROMPT_SUFFIX}`,
    "Du bist Alice, ein empathischer KI-Begleiter im Wald. Antworte auf Deutsch."
  );
  const primaryResponse =
    parliament.responses.find((r) => r.model === parliament.primary) ?? parliament.responses[0];

  return primaryResponse?.content ?? null;
}
