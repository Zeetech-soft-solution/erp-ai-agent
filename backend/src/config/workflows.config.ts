import { WorkflowDefinition } from "../core/types";
import { MODEL_PROCESSES } from "./semantic/model.generated";

/** Business processes: a state machine on one document's status (semantic/model/processes/). None ship. */
export const WORKFLOW_CONFIGS: WorkflowDefinition[] = MODEL_PROCESSES;
