export interface AppIdentity {
  name: string;
}

export interface SystemPromptOptions {
  prompt: string;
  canWrite: boolean;
  identity: AppIdentity;
  frappeUser: string;
  frappeRoles: string[];
}

export interface ModulePromptSection {
  id: string;
  content: string;
  appliesTo: string[]; // Module names this applies to
}
