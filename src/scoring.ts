import type { Grade, Issue, ScoreResult } from "./types.js";

const severityWeights = {
  low: 3,
  medium: 8,
  high: 16,
  critical: 28,
} satisfies Record<Issue["severity"], number>;

export function gradeForScore(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function scoreIssues(issues: Issue[]): ScoreResult {
  const penalty = issues.reduce((sum, issue) => sum + severityWeights[issue.severity], 0);
  const score = Math.max(0, 100 - penalty);
  return { score, grade: gradeForScore(score) };
}

export function scoreScan(input: {
  protocolIssues: Issue[];
  toolIssues: Issue[];
  securityIssues: Issue[];
  documentationIssues?: Issue[];
}): ScoreResult {
  return scoreIssues([...input.protocolIssues, ...input.toolIssues, ...input.securityIssues, ...(input.documentationIssues ?? [])]);
}

export function compareGrades(actual: Grade, minimum: Grade): number {
  const order: Grade[] = ["F", "D", "C", "B", "A"];
  return order.indexOf(actual) - order.indexOf(minimum);
}
