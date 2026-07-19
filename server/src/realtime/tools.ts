/**
 * Function/tool definitions for the live Realtime voice session (the Preceptor Agent).
 * The model already has the full case data embedded in its instructions (server-side only),
 * so these tools don't fetch data - the model fills in the arguments itself from what it
 * already knows, and the client just uses those arguments to update the UI. This keeps the
 * answer key (ground truth diagnosis, ideal reasoning) off the browser entirely.
 */
export const REALTIME_TOOLS = [
  {
    type: "function",
    name: "reveal_vitals",
    description:
      "Reveal the patient's vital signs to the student. Call this only once the student has asked for or checked vitals.",
    parameters: {
      type: "object",
      properties: {
        vitals: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              value: { type: "string" },
              abnormal: { type: "boolean" },
            },
            required: ["label", "value", "abnormal"],
            additionalProperties: false,
          },
        },
      },
      required: ["vitals"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "reveal_lab",
    description: "Reveal one lab result the student has just ordered.",
    parameters: {
      type: "object",
      properties: {
        lab: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            value: { type: "string" },
            normalRange: { type: "string" },
            abnormal: { type: "boolean" },
          },
          required: ["id", "name", "value", "normalRange", "abnormal"],
          additionalProperties: false,
        },
      },
      required: ["lab"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "reveal_imaging",
    description: "Reveal one imaging result the student has just ordered.",
    parameters: {
      type: "object",
      properties: {
        imaging: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            findingSummary: { type: "string" },
          },
          required: ["id", "name", "findingSummary"],
          additionalProperties: false,
        },
      },
      required: ["imaging"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "log_checkpoint",
    description:
      "Log the student's stated diagnosis and reasoning at a checkpoint moment, so it can be scored. Call this right after the student answers a checkpoint question, then wait for the result before reacting.",
    parameters: {
      type: "object",
      properties: {
        checkpointId: { type: "string" },
        studentDiagnosis: { type: "string" },
        studentReasoning: { type: "string", description: "A faithful summary of the student's stated reasoning" },
      },
      required: ["checkpointId", "studentDiagnosis", "studentReasoning"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "end_case",
    description:
      "Call this when the encounter reaches a natural conclusion, to close out the case and generate a study flashcard.",
    parameters: {
      type: "object",
      properties: {
        summary: { type: "string", description: "A one-paragraph summary of how the student did overall" },
      },
      required: ["summary"],
      additionalProperties: false,
    },
  },
];
