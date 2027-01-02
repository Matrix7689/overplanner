// The scores to send when one tap files an Inbox item in one category.
//
// The server logs every strong suggestion that wasn't chosen as a correction,
// which teaches the classifier "not this category". One tap says nothing about
// the others, so when another one is strong too, only the tapped one is sent.
export function filingScores(scores: Record<string, number>, chosen: string, autoSelectThreshold: number): Record<string, number> {
  const otherStrong = Object.entries(scores).some(([slug, score]) => slug !== chosen && score >= autoSelectThreshold);
  return otherStrong ? { [chosen]: scores[chosen] ?? 0 } : scores;
}

// The same for categories picked with "@": a strong suggestion that wasn't
// chosen then wasn't turned down either, so its score is left out.
export const unrejected = (scores: Record<string, number>, chosen: string[], autoSelectThreshold: number): Record<string, number> =>
  Object.fromEntries(Object.entries(scores).filter(([slug, score]) => score < autoSelectThreshold || chosen.includes(slug)));
