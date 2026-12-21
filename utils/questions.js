/** Reads stored questions: a JSON array, sometimes in ```json fences or wrapped in an object. */
export function parseQuestions(raw) {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw.replace(/```json|```/g, "").trim()) : raw;
    const list = Array.isArray(parsed) ? parsed : Object.values(parsed || {}).find(Array.isArray);
    return list || [];
  } catch {
    return [];
  }
}
