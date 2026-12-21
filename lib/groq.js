import "server-only";
import Groq from "groq-sdk";

// Created on first use, so a missing key only affects the AI features
let client = null;
const getClient = () =>
  // The old NEXT_PUBLIC_ name is only a fallback until GROQ_API_KEY is set everywhere
  (client ??= new Groq({ apiKey: process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY, timeout: 50000, maxRetries: 1 }));

/** Error whose message is safe to show to the user. */
export class PublicError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Sends a prompt and returns the AI's reply as parsed JSON. */
export async function askForJson(prompt) {
  let text;
  try {
    const completion = await getClient().chat.completions.create({
      model: "openai/gpt-oss-120b",
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content:
            "You are an expert technical interview coach. Always respond with valid JSON only. No explanations, no markdown, no extra text — only the raw JSON requested.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.8,
      max_tokens: 4096,
    });
    text = completion.choices[0]?.message?.content || "";
  } catch (err) {
    console.error("Groq error:", err?.status, err?.message);
    if (err?.status === 429) throw new PublicError("The AI is busy right now. Please wait a minute and try again.", 429);
    throw new PublicError("The AI could not be reached. Please try again.", 502);
  }
  try {
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    throw new PublicError("The AI gave an unreadable reply. Please try again.", 502);
  }
}
