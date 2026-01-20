import { AIProvider } from '@/types/inspectra';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  errorType?: 'invalid' | 'rate_limited' | 'network' | 'unknown';
}

// Validate Gemini API key by listing models
async function validateGeminiKey(apiKey: string): Promise<ValidationResult> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.ok) {
      return { isValid: true };
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return { isValid: false, error: 'Invalid API key', errorType: 'invalid' };
    }

    if (response.status === 429) {
      return { isValid: false, error: 'Rate limit exceeded. Please try again later.', errorType: 'rate_limited' };
    }

    const errorData = await response.json().catch(() => ({}));
    return { 
      isValid: false, 
      error: errorData?.error?.message || `Request failed with status ${response.status}`,
      errorType: 'unknown'
    };
  } catch (error) {
    return { 
      isValid: false, 
      error: error instanceof Error ? error.message : 'Network error',
      errorType: 'network'
    };
  }
}

// Validate Groq API key with a minimal chat completion request
async function validateGroqKey(apiKey: string): Promise<ValidationResult> {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
    });

    if (response.ok) {
      return { isValid: true };
    }

    if (response.status === 401) {
      return { isValid: false, error: 'Invalid API key', errorType: 'invalid' };
    }

    if (response.status === 429) {
      return { isValid: false, error: 'Rate limit exceeded. Please try again later.', errorType: 'rate_limited' };
    }

    const errorData = await response.json().catch(() => ({}));
    return { 
      isValid: false, 
      error: errorData?.error?.message || `Request failed with status ${response.status}`,
      errorType: 'unknown'
    };
  } catch (error) {
    return { 
      isValid: false, 
      error: error instanceof Error ? error.message : 'Network error',
      errorType: 'network'
    };
  }
}

// Validate Grok (xAI) API key with a minimal chat completion request
async function validateGrokKey(apiKey: string): Promise<ValidationResult> {
  try {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'grok-2',
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
    });

    if (response.ok) {
      return { isValid: true };
    }

    if (response.status === 401) {
      return { isValid: false, error: 'Invalid API key', errorType: 'invalid' };
    }

    if (response.status === 429) {
      return { isValid: false, error: 'Rate limit exceeded. Please try again later.', errorType: 'rate_limited' };
    }

    const errorData = await response.json().catch(() => ({}));
    return { 
      isValid: false, 
      error: errorData?.error?.message || `Request failed with status ${response.status}`,
      errorType: 'unknown'
    };
  } catch (error) {
    return { 
      isValid: false, 
      error: error instanceof Error ? error.message : 'Network error',
      errorType: 'network'
    };
  }
}

export async function validateApiKey(provider: AIProvider, apiKey: string): Promise<ValidationResult> {
  switch (provider) {
    case 'gemini':
      return validateGeminiKey(apiKey);
    case 'groq':
      return validateGroqKey(apiKey);
    case 'grok':
      return validateGrokKey(apiKey);
    default:
      return { isValid: false, error: 'Unknown provider', errorType: 'unknown' };
  }
}
