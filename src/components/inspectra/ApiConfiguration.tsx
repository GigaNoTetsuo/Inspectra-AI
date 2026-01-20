import { useState } from 'react';
import { Eye, EyeOff, Loader2, CheckCircle2, XCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AIProvider, AIModel, PROVIDER_MODELS, ApiKeyStatus } from '@/types/inspectra';
import { cn } from '@/lib/utils';

interface ApiConfigurationProps {
  provider: AIProvider;
  model: string;
  apiKey: string;
  apiKeyStatus: ApiKeyStatus;
  onProviderChange: (provider: AIProvider) => void;
  onModelChange: (model: string) => void;
  onApiKeyChange: (key: string) => void;
  onTestApiKey: () => void;
}

const PROVIDER_INFO: Record<AIProvider, { name: string; icon: string }> = {
  gemini: { name: 'Google Gemini', icon: '✨' },
  groq: { name: 'Groq', icon: '⚡' },
  grok: { name: 'xAI Grok', icon: '🤖' },
};

export function ApiConfiguration({
  provider,
  model,
  apiKey,
  apiKeyStatus,
  onProviderChange,
  onModelChange,
  onApiKeyChange,
  onTestApiKey,
}: ApiConfigurationProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const models: AIModel[] = PROVIDER_MODELS[provider];

  const handleProviderChange = (newProvider: AIProvider) => {
    onProviderChange(newProvider);
    onModelChange(PROVIDER_MODELS[newProvider][0].id);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="provider">AI Provider</Label>
          <Select value={provider} onValueChange={(v) => handleProviderChange(v as AIProvider)}>
            <SelectTrigger id="provider" className="bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(PROVIDER_INFO) as AIProvider[]).map((p) => (
                <SelectItem key={p} value={p}>
                  <span className="flex items-center gap-2">
                    <span>{PROVIDER_INFO[p].icon}</span>
                    <span>{PROVIDER_INFO[p].name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="model">Model</Label>
          <Select value={model} onValueChange={onModelChange}>
            <SelectTrigger id="model" className="bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  <div className="flex flex-col">
                    <span className="font-medium">{m.name}</span>
                    <span className="text-xs text-muted-foreground">{m.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="apiKey">API Key</Label>
        <div className="flex gap-2">
          <div className="relative flex-1 input-glow rounded-lg">
            <Input
              id="apiKey"
              type={showApiKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder={`Enter your ${PROVIDER_INFO[provider].name} API key`}
              className={cn(
                'pr-10 bg-secondary border-border font-mono text-sm',
                apiKeyStatus === 'valid' && 'border-success/50',
                apiKeyStatus === 'invalid' && 'border-destructive/50'
              )}
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <Button
            variant="outline"
            onClick={onTestApiKey}
            disabled={!apiKey || apiKeyStatus === 'testing'}
            className={cn(
              'min-w-[120px]',
              apiKeyStatus === 'valid' && 'border-success/50 text-success',
              apiKeyStatus === 'invalid' && 'border-destructive/50 text-destructive'
            )}
          >
            {apiKeyStatus === 'testing' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Testing...
              </>
            ) : apiKeyStatus === 'valid' ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Valid
              </>
            ) : apiKeyStatus === 'invalid' ? (
              <>
                <XCircle className="w-4 h-4" />
                Invalid
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Test Key
              </>
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Your API key is never stored and is only used for this session.
        </p>
      </div>
    </div>
  );
}
