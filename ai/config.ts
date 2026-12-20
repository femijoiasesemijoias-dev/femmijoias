import { askSpecializedAgents, ChatHistoryItem } from "./agents";

/**
 * Função de interface principal para o Chatbot (FEMMI / Aurea).
 * Encaminha as mensagens para os agentes especializados de Vendas e Atendimento
 * sob a orquestração do Router Agent.
 */
export async function askAurea(userInput: string, history: ChatHistoryItem[]) {
  return askSpecializedAgents(userInput, history);
}
