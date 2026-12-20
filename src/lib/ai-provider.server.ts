/**
 * Where the admin AI tools (blog writer, tour builder, research) send their
 * requests. Any OpenAI-compatible chat-completions API works.
 *
 * Default: Cloudflare Workers AI through the worker's AI binding (free daily
 * allowance, no key needed). To use another provider instead, set AI_API_KEY
 * (e.g. a free Google Gemini key) and optionally AI_BASE_URL and AI_MODEL.
 */
const GEMINI_OPENAI_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const DEFAULT_MODEL = "gemini-2.5-flash";

export type AiEndpoint = { url: string; headers: Record<string, string>; model: string };

export function aiEndpoint(): AiEndpoint | null {
  const key = process.env["AI_API_KEY"];
  if (key) {
    return {
      url: process.env["AI_BASE_URL"] || GEMINI_OPENAI_URL,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      model: process.env["AI_MODEL"] || DEFAULT_MODEL,
    };
  }
  return null;
}

export function aiNotConfiguredError() {
  return new Error("AI is not available right now. Try again in a minute.");
}

const WORKERS_AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

type Message = { role: string; content: string };
type JsonSchemaFormat = { name: string; schema: Record<string, unknown>; strict?: boolean };

/**
 * Ask the AI for a JSON answer and return its text. Uses AI_API_KEY when set,
 * otherwise Cloudflare Workers AI (free) through the "AI" binding.
 */
export async function aiJson(messages: Message[], format: JsonSchemaFormat): Promise<string> {
  const ai = aiEndpoint();
  if (ai) {
    const res = await fetch(ai.url, {
      method: "POST",
      headers: ai.headers,
      body: JSON.stringify({
        model: ai.model,
        messages,
        response_format: { type: "json_schema", json_schema: format },
      }),
    });
    if (!res.ok) throw aiHttpError(res.status, await res.text());
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("AI returned an empty response. Try again.");
    return content;
  }

  let binding: { run: (model: string, input: unknown) => Promise<unknown> } | undefined;
  try {
    const workersMod = "cloudflare:workers";
    const { env } = (await import(/* @vite-ignore */ workersMod)) as { env: Record<string, any> };
    binding = env["AI"];
  } catch {
    binding = undefined;
  }
  if (!binding) throw aiNotConfiguredError();

  const withHint: Message[] = [
    ...messages.slice(0, -1),
    {
      ...messages[messages.length - 1],
      content: `${messages[messages.length - 1]?.content ?? ""}\n\nAnswer with one JSON object only, matching the requested fields.`,
    },
  ];
  let out: unknown;
  try {
    out = await binding.run(WORKERS_AI_MODEL, {
      messages: withHint,
      response_format: { type: "json_schema", json_schema: format.schema },
      max_tokens: 4096,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/limit|quota|429|neuron/i.test(msg))
      throw new Error("The free daily AI allowance is used up. Try again tomorrow.");
    throw new Error(`AI request failed. ${msg.slice(0, 200)}`);
  }
  const response = (out as { response?: unknown })?.response;
  if (response == null) throw new Error("AI returned an empty response. Try again.");
  if (typeof response === "string") {
    // Some models wrap JSON in text or code fences; keep the JSON part.
    const start = response.indexOf("{");
    const end = response.lastIndexOf("}");
    return start >= 0 && end > start ? response.slice(start, end + 1) : response;
  }
  return JSON.stringify(response);
}

export function aiHttpError(status: number, body: string) {
  if (status === 429)
    return new Error("AI is busy or the free daily limit is reached. Try again later.");
  if (status === 401 || status === 403)
    return new Error("The AI key was refused. Check the AI_API_KEY secret.");
  return new Error(`AI request failed (${status}). ${body.slice(0, 300)}`);
}

/** Plain-text chat answer (website assistant). Same provider order as aiJson. */
export async function aiText(messages: Message[], maxTokens = 500): Promise<string> {
  const ai = aiEndpoint();
  if (ai) {
    const res = await fetch(ai.url, {
      method: "POST",
      headers: ai.headers,
      body: JSON.stringify({ model: ai.model, messages, max_tokens: maxTokens }),
    });
    if (!res.ok) throw aiHttpError(res.status, await res.text());
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content?.trim() || "";
  }
  let binding: { run: (model: string, input: unknown) => Promise<unknown> } | undefined;
  try {
    const workersMod = "cloudflare:workers";
    const { env } = (await import(/* @vite-ignore */ workersMod)) as { env: Record<string, any> };
    binding = env["AI"];
  } catch {
    binding = undefined;
  }
  if (!binding) throw aiNotConfiguredError();
  const out = await binding.run(WORKERS_AI_MODEL, { messages, max_tokens: maxTokens });
  const response = (out as { response?: unknown })?.response;
  return typeof response === "string" ? response.trim() : "";
}
