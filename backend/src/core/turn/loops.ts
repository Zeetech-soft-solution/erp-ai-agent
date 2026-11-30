/**
 * Loop engineering of communication: the three loops a question runs through.
 * Headings only; the implementation is not included in this distribution
 * (docs/SELF_HOSTED_STRUCTURE.md, "Loops").
 *
 *   1. Question loop
 *   2. Fetch loop
 *   3. Delegation loop
 */
import type { StepOutcome, TurnStep } from "./types";
import type { AgentAnswer, AgentTask } from "../../agentClient/a2a";
import { notIncluded } from "../../structure/notIncluded";

/** 1. Question loop: until the question is answered or stopped. */
export async function questionLoop(_step: TurnStep): Promise<StepOutcome> {
  return notIncluded("loops.questionLoop");
}

/** 2. Fetch loop: ERP data or a change, brought back into the question. */
export async function fetchLoop(_turnId: string, _result: unknown): Promise<StepOutcome> {
  return notIncluded("loops.fetchLoop");
}

/** 3. Delegation loop: tasks to specialist agents, their answers brought back. */
export async function delegationLoop(_tasks: AgentTask[]): Promise<AgentAnswer[]> {
  return notIncluded("loops.delegationLoop");
}
