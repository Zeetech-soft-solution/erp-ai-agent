/**
 * Deep analysis: a longer plan run outside the chat.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../../structure/notIncluded";

export interface PlanStep {
  id: string;
  dependsOn: string[];
}

export interface ExecutionPlan {
  question: string;
  steps: PlanStep[];
}

export async function runPlan(_plan: ExecutionPlan): Promise<unknown> {
  return notIncluded("deep_analysis.run");
}
