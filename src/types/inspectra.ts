export type AIProvider = 'gemini' | 'groq' | 'grok';

export interface AIModel {
  id: string;
  name: string;
  description: string;
}

export const PROVIDER_MODELS: Record<AIProvider, AIModel[]> = {
  gemini: [
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: 'Fast and efficient for most tasks' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', description: 'Advanced reasoning capabilities' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', description: 'Balanced speed and quality' },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', description: 'Versatile large model' },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', description: 'Ultra-fast inference' },
    { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', description: 'Mixture of experts model' },
  ],
  grok: [
    { id: 'grok-2', name: 'Grok 2', description: 'Latest Grok model' },
    { id: 'grok-2-mini', name: 'Grok 2 Mini', description: 'Faster, compact version' },
  ],
};

export type ProjectSourceType = 'github' | 'local';

export type VenvType = 'venv' | 'conda' | 'poetry' | 'none';

export type TestType = 'static' | 'dynamic' | 'sql';

export const TEST_TYPE_INFO: Record<TestType, { name: string; description: string; icon: string }> = {
  static: {
    name: 'Static Testing',
    description: 'Analyze code without execution for bugs, vulnerabilities, and style issues',
    icon: '🔍',
  },
  dynamic: {
    name: 'Dynamic Testing',
    description: 'Execute code with test inputs to find runtime errors and behavior issues',
    icon: '⚡',
  },
  sql: {
    name: 'SQL Query Optimization',
    description: 'Analyze and optimize SQL queries for better performance',
    icon: '🗃️',
  },
};

// Directory structure from webhook
export interface DirectoryNode {
  name: string;
  type: 'file' | 'folder';
  path: string;
  children?: DirectoryNode[];
}

export interface ProjectSource {
  type: ProjectSourceType;
  path: string;
  metadata?: {
    files?: FileList;
    repoOwner?: string;
    repoName?: string;
    directoryStructure?: DirectoryNode;
    fileCount?: number;
  };
}

export interface ExecutionSettings {
  venvType: VenvType;
  venvName: string;
  installDependencies: boolean;
  testType: TestType;
}

export interface StoredCredentials {
  provider: AIProvider;
  model: string;
  apiKey: string;
}

// API Request Types
export interface ApiKeyTestRequest {
  provider: AIProvider;
  model: string;
  apiKey: string;
}

export interface ProjectSourceRequest {
  projectSource: ProjectSource;
}

export interface StartAnalysisRequest {
  venvType: VenvType;
  venvName: string;
  installDependencies: boolean;
  testType: TestType;
}

// Legacy combined request (for reference)
export interface AnalysisRequest {
  provider: AIProvider;
  model: string;
  apiKey: string;
  projectSource: ProjectSource;
  executionSettings: ExecutionSettings;
}

export type ApiKeyStatus = 'idle' | 'testing' | 'valid' | 'invalid';
