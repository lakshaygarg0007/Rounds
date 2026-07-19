import { openai } from "../openaiClient";

type ReasoningEffort = "none" | "low" | "medium" | "high" | "xhigh" | "max";

/**
 * Shared helper for agents that need a structured JSON response from the Responses API.
 * Uses text.format = json_schema (strict) so the model's output always matches the given shape.
 */
export async function callStructured<T>(params: {
  model: string;
  instructions: string;
  input: string;
  schemaName: string;
  schema: Record<string, unknown>;
  reasoningEffort?: ReasoningEffort;
}): Promise<T> {
  const response = await openai.responses.create({
    model: params.model,
    reasoning: { effort: params.reasoningEffort ?? "medium" },
    instructions: params.instructions,
    input: params.input,
    text: {
      format: {
        type: "json_schema",
        name: params.schemaName,
        strict: true,
        schema: params.schema,
      },
    },
  } as any);

  return JSON.parse((response as any).output_text) as T;
}
