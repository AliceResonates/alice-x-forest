import { ChatMessage } from "./ModelRouter";

const DEFAULT_WINDOW_SIZE = 10; // 5 user/assistant turn pairs
const MIN_WINDOW_SIZE = 2;
const MAX_WINDOW_SIZE = 40;
const MAX_TRACKED_SESSIONS = 200;

function resolveWindowSize(): number {
  const raw = process.env.ALICE_SLIDING_WINDOW_SIZE;
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  if (!Number.isFinite(parsed)) return DEFAULT_WINDOW_SIZE;
  return Math.min(MAX_WINDOW_SIZE, Math.max(MIN_WINDOW_SIZE, parsed));
}

export class ConversationWindow {
  private readonly maxMessages: number;
  private readonly maxSessions: number;
  private readonly sessions = new Map<string, ChatMessage[]>();

  constructor(
    maxMessages: number = resolveWindowSize(),
    maxSessions: number = MAX_TRACKED_SESSIONS
  ) {
    this.maxMessages = Math.min(MAX_WINDOW_SIZE, Math.max(MIN_WINDOW_SIZE, maxMessages));
    this.maxSessions = Math.max(1, maxSessions);
  }

  private trim(messages: ChatMessage[]): ChatMessage[] {
    if (messages.length <= this.maxMessages) return messages;
    return messages.slice(messages.length - this.maxMessages);
  }

  private setSession(sessionId: string, messages: ChatMessage[]): void {
    if (!this.sessions.has(sessionId) && this.sessions.size >= this.maxSessions) {
      const oldestKey = this.sessions.keys().next().value;
      if (oldestKey !== undefined) {
        this.sessions.delete(oldestKey);
      }
    }
    this.sessions.set(sessionId, this.trim(messages));
  }

  async getWindow(
    sessionId: string,
    hydrate?: (sessionId: string, limit: number) => Promise<ChatMessage[]>
  ): Promise<ChatMessage[]> {
    const cached = this.sessions.get(sessionId);
    if (cached) {
      return cached.map((m) => ({ ...m }));
    }

    if (!hydrate) return [];

    const loaded = await hydrate(sessionId, this.maxMessages);
    const trimmed = this.trim(loaded.map((m) => ({ ...m })));
    this.setSession(sessionId, trimmed);
    return trimmed.map((m) => ({ ...m }));
  }

  appendTurn(sessionId: string, userMessage: string, assistantMessage: string): void {
    const existing = this.sessions.get(sessionId) ?? [];
    const next: ChatMessage[] = [
      ...existing,
      { role: "user", content: userMessage },
      { role: "assistant", content: assistantMessage },
    ];
    this.setSession(sessionId, next);
  }
}

export const conversationWindow = new ConversationWindow();
