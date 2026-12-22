import { askSpecializedAgents, ChatHistoryItem } from "./agents";

/**
 * Função de interface principal para a Consultora Virtual FEMMI.
 * Usa Google Gemini 2.5 Flash como motor principal (com fallback OpenAI e contingência).
 */
export async function askAurea(
  userInput: string,
  history: ChatHistoryItem[],
  currentPath?: string
) {
  return askSpecializedAgents(userInput, history, currentPath);
}
