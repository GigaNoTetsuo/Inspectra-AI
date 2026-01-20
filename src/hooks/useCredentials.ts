import { useState, useEffect } from 'react';
import { StoredCredentials, AIProvider, PROVIDER_MODELS } from '@/types/inspectra';

const CREDENTIALS_KEY = 'inspectra_credentials';

export function useCredentials() {
  const [credentials, setCredentials] = useState<StoredCredentials | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load credentials from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(CREDENTIALS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as StoredCredentials;
        setCredentials(parsed);
      }
    } catch (error) {
      console.error('Failed to load credentials:', error);
    }
    setIsLoaded(true);
  }, []);

  const saveCredentials = (provider: AIProvider, model: string, apiKey: string) => {
    const newCredentials: StoredCredentials = { provider, model, apiKey };
    try {
      localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(newCredentials));
      setCredentials(newCredentials);
    } catch (error) {
      console.error('Failed to save credentials:', error);
    }
  };

  const clearCredentials = () => {
    try {
      localStorage.removeItem(CREDENTIALS_KEY);
      setCredentials(null);
    } catch (error) {
      console.error('Failed to clear credentials:', error);
    }
  };

  const getDefaultProvider = (): AIProvider => credentials?.provider ?? 'gemini';
  const getDefaultModel = (): string => 
    credentials?.model ?? PROVIDER_MODELS[getDefaultProvider()][0].id;
  const getDefaultApiKey = (): string => credentials?.apiKey ?? '';

  return {
    credentials,
    isLoaded,
    saveCredentials,
    clearCredentials,
    getDefaultProvider,
    getDefaultModel,
    getDefaultApiKey,
    hasStoredCredentials: !!credentials,
  };
}
