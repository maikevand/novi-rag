import type { InferUITools, UIMessage } from "ai";
import type { tools } from "@/lib/tools";

// RAG: metadata met de bronnen van een antwoord
export type ChatMetadata = {
  bronnen?: string[];
};

export type ChatMessage = UIMessage<
  ChatMetadata,
  never,
  InferUITools<typeof tools>
>;

export type ChatMessagePart = ChatMessage["parts"][number];
