import { useState, useEffect } from 'react';
import { ArrowRight, Loader2, Rocket, Send, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Header } from '@/components/inspectra/Header';
import { StepCard } from '@/components/inspectra/StepCard';
import { ApiConfiguration } from '@/components/inspectra/ApiConfiguration';
import { ProjectSourceSelector } from '@/components/inspectra/ProjectSourceSelector';
import { ExecutionSettings } from '@/components/inspectra/ExecutionSettings';
import { useToast } from '@/hooks/use-toast';
import { useCredentials } from '@/hooks/useCredentials';
import { validateApiKey } from '@/services/apiKeyValidator';
import {
  AIProvider,
  PROVIDER_MODELS,
  ProjectSource,
  ExecutionSettings as ExecutionSettingsType,
  ApiKeyStatus,
  ProjectSourceRequest,
  StartAnalysisRequest,
} from '@/types/inspectra';

const PROVIDER_NAMES: Record<AIProvider, string> = {
  gemini: 'Google Gemini',
  groq: 'Groq',
  grok: 'xAI Grok',
};

const Index = () => {
  const { toast } = useToast();
  const {
    isLoaded,
    saveCredentials,
    getDefaultProvider,
    getDefaultModel,
    getDefaultApiKey,
    hasStoredCredentials
  } = useCredentials();

  // API Configuration State
  const [provider, setProvider] = useState<AIProvider>('gemini');
  const [model, setModel] = useState<string>(PROVIDER_MODELS.gemini[0].id);
  const [apiKey, setApiKey] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus>('idle');
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  // Project Source State
  const [projectSource, setProjectSource] = useState<ProjectSource | null>(null);
  const [isProjectSubmitted, setIsProjectSubmitted] = useState(false);
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Execution Settings State
  const [executionSettings, setExecutionSettings] = useState<ExecutionSettingsType>({
    venvType: 'venv',
    venvName: '.venv',
    installDependencies: true,
    testType: 'static',
  });

  // Final Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load stored credentials on mount
  useEffect(() => {
    if (isLoaded) {
      setProvider(getDefaultProvider());
      setModel(getDefaultModel());
      const storedKey = getDefaultApiKey();
      if (storedKey) {
        setApiKey(storedKey);
        setApiKeyStatus('valid'); // Assume valid if previously stored
      }
    }
  }, [isLoaded]);

  // Step completion logic
  const isStep1Complete = apiKeyStatus === 'valid';
  const isStep2Complete = projectSource !== null && isProjectSubmitted;
  const isStep3Complete = true; // Settings always have defaults
  const canSubmitProject = isStep1Complete && projectSource !== null && !isProjectSubmitted;
  const canStartAnalysis = isStep1Complete && isStep2Complete && !isSubmitting;

  // API Call 1: Test and store API key
  const handleTestApiKey = async () => {
    if (!apiKey) return;

    setApiKeyStatus('testing');

    try {
      const result = await validateApiKey(provider, apiKey);

      if (result.isValid) {
        setApiKeyStatus('valid');
        // Store credentials in localStorage
        saveCredentials(provider, model, apiKey);
        toast({
          title: 'API Key Validated & Stored',
          description: 'Your credentials have been saved for this session.',
        });
      } else {
        setApiKeyStatus('invalid');

        // Show specific error message based on error type
        let title = 'Invalid API Key';
        let description = result.error || 'The API key could not be verified.';

        if (result.errorType === 'rate_limited') {
          title = 'Rate Limited';
          description = result.error || 'Too many requests. Please try again later.';
        } else if (result.errorType === 'network') {
          title = 'Network Error';
          description = result.error || 'Could not connect to the API. Check your connection.';
        }

        toast({
          title,
          description,
          variant: 'destructive',
        });
      }
    } catch (error) {
      setApiKeyStatus('invalid');
      toast({
        title: 'Validation Error',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  const handleProviderChange = (newProvider: AIProvider) => {
    setProvider(newProvider);
    setModel(PROVIDER_MODELS[newProvider][0].id);
    setApiKeyStatus('idle');
  };

  // API Call 2: Submit project source and metadata
  const handleSubmitProject = async () => {
    if (!canSubmitProject || !projectSource) return;

    setIsSubmittingProject(true);
    setUploadStatus('Starting upload...');
    setUploadProgress(0);

    const request: ProjectSourceRequest = {
      projectSource,
    };

    console.log('Submitting project source:', request);
    
    try {
      // Step 1: Submit the project source
      const response = await fetch('http://127.0.0.1:8000/upload_project', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: request.projectSource.path,
          type: request.projectSource.type
        })
      });

      if (!response.ok) {
        setIsSubmittingProject(false);
        setUploadStatus('');
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Upload started, task ID:', data.task_id);
      
      const taskId = data.task_id;
      
      // Step 2: Poll the status endpoint
      const pollStatus = async (): Promise<void> => {
        const statusInterval = setInterval(async () => {
          try {
            const statusResponse = await fetch(`http://127.0.0.1:8000/upload_status/${taskId}`);
            
            if (!statusResponse.ok) {
              clearInterval(statusInterval);
              throw new Error(`Status check failed: ${statusResponse.status}`);
            }
            
            const statusData = await statusResponse.json();
            console.log('Upload status:', statusData);
            
            setUploadStatus(statusData.message);
            setUploadProgress(statusData.progress || 0);
            
            // Stop polling if completed or failed
            if (statusData.status === 'completed') {
              clearInterval(statusInterval);
              setIsSubmittingProject(false);
              setIsProjectSubmitted(true);
              setUploadStatus('');
              toast({
                title: 'Project Source Received',
                description: `${projectSource.type === 'github' ? 'Repository' : 'Local project'} has been uploaded successfully.`,
              });
            } else if (statusData.status === 'failed') {
              clearInterval(statusInterval);
              setIsSubmittingProject(false);
              setUploadStatus('');
              throw new Error(statusData.message || 'Upload failed');
            }
          } catch (error) {
            clearInterval(statusInterval);
            setIsSubmittingProject(false);
            setUploadStatus('');
            console.error('Status polling error:', error);
            toast({
              title: 'Error Checking Upload Status',
              description: error instanceof Error ? error.message : 'An unexpected error occurred.',
              variant: 'destructive',
            });
          }
        }, 1000); // Poll every 1 second
        
        // Initial status check
        try {
          const initialStatusResponse = await fetch(`http://127.0.0.1:8000/upload_status/${taskId}`);
          if (initialStatusResponse.ok) {
            const initialStatusData = await initialStatusResponse.json();
            setUploadStatus(initialStatusData.message);
            setUploadProgress(initialStatusData.progress || 0);
            
            if (initialStatusData.status === 'completed') {
              clearInterval(statusInterval);
              setIsSubmittingProject(false);
              setIsProjectSubmitted(true);
              setUploadStatus('');
              toast({
                title: 'Project Source Received',
                description: `${projectSource.type === 'github' ? 'Repository' : 'Local project'} has been uploaded successfully.`,
              });
              return;
            } else if (initialStatusData.status === 'failed') {
              clearInterval(statusInterval);
              setIsSubmittingProject(false);
              setUploadStatus('');
              throw new Error(initialStatusData.message || 'Upload failed');
            }
          }
        } catch (error) {
          clearInterval(statusInterval);
          throw error;
        }
      };
      
      // Start polling
      await pollStatus();
      
    } catch (error) {
      console.error('API Error:', error);
      setIsSubmittingProject(false);
      setUploadStatus('');
      toast({
        title: 'Error Uploading Project Source',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

// API Call 3: Start analysis with execution settings and test type
const handleStartAnalysis = async () => {
  if (!canStartAnalysis) return;

  setIsSubmitting(true);

  const request: StartAnalysisRequest = {
    venvType: executionSettings.venvType,
    venvName: executionSettings.venvName,
    installDependencies: executionSettings.installDependencies,
    testType: executionSettings.testType,
  };

  console.log('Starting analysis with settings:', request);

  // Simulate API call (replace with actual backend call)
   try {
    const response = await fetch('http://127.0.0.1:8000/env_setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        venvName : request.venvName,
        venvType : request.venvType,
        testType: request.testType,
        installDependencies: request.installDependencies
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Env Setup Response:', data);
  } catch (error) {
    console.error('Env Setup Error:', error);
  }

  await new Promise((resolve) => setTimeout(resolve, 2000));

  toast({
    title: 'Analysis Started',
    description: `${executionSettings.testType.charAt(0).toUpperCase() + executionSettings.testType.slice(1)} testing has been queued and will begin shortly.`,
  });

  setIsSubmitting(false);
};

// Reset project when source changes
const handleProjectSourceChange = (source: ProjectSource | null) => {
  setProjectSource(source);
  setIsProjectSubmitted(false);
};

return (
  <div className="min-h-screen bg-background">
    {/* Background gradient */}
    <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-transparent to-cyan-500/5 pointer-events-none" />

    {/* API Configuration Sheet Button */}
    <Sheet open={isConfigOpen} onOpenChange={setIsConfigOpen}>
      <SheetTrigger asChild>
        <Button
          variant={isStep1Complete ? "outline" : "default"}
          size="sm"
          className="fixed top-4 right-4 z-50 gap-2"
        >
          <Settings className="w-4 h-4" />
          {isStep1Complete ? (
            <span className="hidden sm:inline">{PROVIDER_NAMES[provider]}</span>
          ) : (
            <span className="hidden sm:inline">Configure API</span>
          )}
          {isStep1Complete && (
            <span className="w-2 h-2 rounded-full bg-success" />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>API Configuration</SheetTitle>
          <SheetDescription>
            Select your AI provider and validate your API key
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6">
          <ApiConfiguration
            provider={provider}
            model={model}
            apiKey={apiKey}
            apiKeyStatus={apiKeyStatus}
            onProviderChange={handleProviderChange}
            onModelChange={setModel}
            onApiKeyChange={(key) => {
              setApiKey(key);
              if (apiKeyStatus !== 'idle') setApiKeyStatus('idle');
            }}
            onTestApiKey={handleTestApiKey}
          />
          {hasStoredCredentials && apiKeyStatus === 'valid' && (
            <p className="text-xs text-success mt-4">
              ✓ Credentials stored locally for this session
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>

    <div className="relative container max-w-3xl mx-auto py-12 px-4 pt-16">

      <Header />

      {/* API Status Banner */}
      {!isStep1Complete && (
        <div className="mb-6 p-4 rounded-lg border border-primary/30 bg-primary/5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">API Key Required</p>
            <p className="text-xs text-muted-foreground">Configure your AI provider to start analysis</p>
          </div>
          <Button size="sm" onClick={() => setIsConfigOpen(true)}>
            <Settings className="w-4 h-4 mr-2" />
            Configure
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {/* Step 1: Project Source */}
        <StepCard
          step={1}
          title="Project Source"
          description="Provide a GitHub URL or upload a local directory"
          isActive={isStep1Complete && !isStep2Complete}
          isCompleted={isStep2Complete}
        >
          <ProjectSourceSelector
            source={projectSource}
            onSourceChange={handleProjectSourceChange}
          />

          {/* Submit Project Button */}
          <div className="mt-4 pt-4 border-t border-border space-y-3">
            <Button
              variant="outline"
              className="w-full"
              disabled={!canSubmitProject || isSubmittingProject}
              onClick={handleSubmitProject}
            >
              {isSubmittingProject ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading Project...
                </>
              ) : isProjectSubmitted ? (
                <>
                  <span className="text-success">✓</span>
                  Project Submitted
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Project Source
                </>
              )}
            </Button>
            {isSubmittingProject && uploadStatus && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{uploadStatus}</span>
                  <span className="text-muted-foreground">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}
          </div>
        </StepCard>

        {/* Step 2: Execution Settings */}
        <StepCard
          step={2}
          title="Execution Settings"
          description="Configure environment, dependencies, and test type"
          isActive={isStep1Complete && isStep2Complete}
          isCompleted={isStep3Complete && isStep2Complete}
        >
          <ExecutionSettings
            settings={executionSettings}
            onSettingsChange={setExecutionSettings}
          />
        </StepCard>

        {/* Start Analysis Button */}
        <div className="pt-4">
          <Button
            variant="glow"
            size="lg"
            className="w-full"
            disabled={!canStartAnalysis}
            onClick={handleStartAnalysis}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Starting Analysis...
              </>
            ) : (
              <>
                <Rocket className="w-5 h-5" />
                Start {executionSettings.testType === 'sql' ? 'SQL Optimization' : `${executionSettings.testType.charAt(0).toUpperCase() + executionSettings.testType.slice(1)} Testing`}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </Button>
          {!canStartAnalysis && !isSubmitting && (
            <p className="text-center text-sm text-muted-foreground mt-3">
              {!isStep1Complete
                ? 'Please validate your API key to continue'
                : !isStep2Complete
                  ? 'Please submit your project source to continue'
                  : ''}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 text-center text-sm text-muted-foreground">
        <p>InspectraAI • AI-Powered Code Analysis</p>
      </footer>
    </div>
  </div>
);
};

export default Index;
