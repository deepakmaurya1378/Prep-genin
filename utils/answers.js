/** Groups saved answers by question. Each group lists attempts oldest first (rows must be sorted by id). */
export function groupByQuestion(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.question)) groups.set(row.question, []);
    groups.get(row.question).push(row);
  }
  return [...groups.values()];
}

/** The most recent attempt at each question, which is what scores are based on. */
export const latestAnswers = (rows) => groupByQuestion(rows).map((attempts) => attempts[attempts.length - 1]);
