import { useState, useEffect, useRef } from 'react';
import { Github, FolderOpen, X, FileCode2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProjectSource, ProjectSourceType, DirectoryNode } from '@/types/inspectra';
import { cn } from '@/lib/utils';

interface ProjectSourceSelectorProps {
  source: ProjectSource | null;
  onSourceChange: (source: ProjectSource | null) => void;
}

// Helper function to count files in directory structure
const countFiles = (node: DirectoryNode): number => {
  if (node.type === 'file') {
    return 1;
  }
  if (node.children) {
    return node.children.reduce((count, child) => count + countFiles(child), 0);
  }
  return 0;
};

export function ProjectSourceSelector({ source, onSourceChange }: ProjectSourceSelectorProps) {
  const [activeTab, setActiveTab] = useState<ProjectSourceType | null>(source?.type || null);
  const [githubUrl, setGithubUrl] = useState(source?.type === 'github' ? source.path : '');
  const [directoryStructure, setDirectoryStructure] = useState<DirectoryNode | null>(
    source?.type === 'local' ? source.metadata?.directoryStructure || null : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Poll the webhook endpoint for local project source
  // Poll the webhook endpoint for local project source
useEffect(() => {
  if (activeTab === 'local') {
    // If we already have directory structure, don't poll
    if (directoryStructure) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const pollProjectSource = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/project-source');

        // If project source is detected (status 200), stop polling
        if (response.status === 200) {
          // Stop polling immediately
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }

          const data = await response.json();

          // Handle different possible response formats from the webhook
          if (data && typeof data === 'object') {
            let rootNode: DirectoryNode;

            // If data is already a DirectoryNode structure
            if (data.type && (data.type === 'file' || data.type === 'folder')) {
              rootNode = data as DirectoryNode;
            }
            // If data has a root or directory property
            else if (data.root || data.directory) {
              rootNode = (data.root || data.directory) as DirectoryNode;
            }
            // Otherwise, treat the whole object as the root directory
            else {
              rootNode = {
                name: data.name || data.path?.split('/').pop() || 'project',
                type: 'folder',
                path: data.path || '/',
                children: data.children || []
              };
            }

            setDirectoryStructure(rootNode);
            const fileCount = countFiles(rootNode);
            const projectPath = rootNode.path || rootNode.name || data.path || 'project';

            onSourceChange({
              type: 'local',
              path: projectPath,
              metadata: {
                directoryStructure: rootNode,
                fileCount: fileCount,
              },
            });

            setIsLoading(false);
          }
          return; // Exit early since we got the data
        }

        // If not detected (404 or other errors), keep polling
        if (!response.ok) {
          if (response.status === 404) {
            // No project source yet, will continue polling after 5 seconds
            setIsLoading(true);
            return;
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      } catch (err) {
        console.error('Error fetching project source:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch project source');
        setIsLoading(false);
        // On error, continue polling after 5 seconds
      }
    };

    // Don't call immediately - only start polling after 5 seconds if not detected
    // First call after 5 seconds
    pollingIntervalRef.current = setInterval(pollProjectSource, 5000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  } else {
    // Stop polling when local tab is not active
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    setIsLoading(false);
  }
}, [activeTab]); // Removed onSourceChange from dependencies

  const handleTabChange = (tab: ProjectSourceType) => {
    if (activeTab === tab) {
      setActiveTab(null);
      onSourceChange(null);
      setDirectoryStructure(null);
    } else {
      setActiveTab(tab);
      if (tab === 'github' && githubUrl) {
        updateGithubSource(githubUrl);
      } else if (tab === 'local' && directoryStructure) {
        const fileCount = countFiles(directoryStructure);
        onSourceChange({
          type: 'local',
          path: directoryStructure.path || directoryStructure.name,
          metadata: {
            directoryStructure: directoryStructure,
            fileCount: fileCount,
          },
        });
      } else {
        onSourceChange(null);
      }
    }
  };

  const parseGithubUrl = (url: string) => {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (match) {
      return { repoOwner: match[1], repoName: match[2].replace('.git', '') };
    }
    return null;
  };

  const updateGithubSource = (url: string) => {
    setGithubUrl(url);
    if (url) {
      const parsed = parseGithubUrl(url);
      onSourceChange({
        type: 'github',
        path: url,
        metadata: parsed || undefined,
      });
    } else {
      onSourceChange(null);
    }
  };

  const clearSelection = () => {
    setDirectoryStructure(null);
    setGithubUrl('');
    onSourceChange(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => handleTabChange('github')}
          className={cn(
            'flex items-center justify-center gap-3 p-4 rounded-lg border transition-all duration-200',
            activeTab === 'github'
              ? 'border-primary bg-primary/10 text-foreground'
              : 'border-border bg-secondary/50 text-muted-foreground hover:border-primary/50 hover:text-foreground'
          )}
        >
          <Github className="w-5 h-5" />
          <span className="font-medium">GitHub Repository</span>
        </button>
        <button
          onClick={() => handleTabChange('local')}
          className={cn(
            'flex items-center justify-center gap-3 p-4 rounded-lg border transition-all duration-200',
            activeTab === 'local'
              ? 'border-primary bg-primary/10 text-foreground'
              : 'border-border bg-secondary/50 text-muted-foreground hover:border-primary/50 hover:text-foreground'
          )}
        >
          <FolderOpen className="w-5 h-5" />
          <span className="font-medium">Local Directory</span>
        </button>
      </div>

      {activeTab === 'github' && (
        <div className="animate-fade-in space-y-2">
          <Label htmlFor="github-url">Repository URL</Label>
          <div className="relative input-glow rounded-lg">
            <Input
              id="github-url"
              type="url"
              value={githubUrl}
              onChange={(e) => updateGithubSource(e.target.value)}
              placeholder="https://github.com/username/repository"
              className="bg-secondary border-border font-mono text-sm"
            />
          </div>
          {source?.type === 'github' && source.metadata?.repoOwner && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileCode2 className="w-4 h-4" />
              <span>
                {source.metadata.repoOwner}/{source.metadata.repoName}
              </span>
            </div>
          )}
        </div>
      )}

      {activeTab === 'local' && (
        <div className="animate-fade-in space-y-3">
          {isLoading && !directoryStructure ? (
            <div className="flex items-center justify-center p-8 rounded-lg border-2 border-dashed border-border">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
                <div className="text-center">
                  <p className="font-medium">Waiting for project source...</p>
                  <p className="text-sm">Listening to webhook at 127.0.0.1:8000/project-source</p>
                </div>
              </div>
            </div>
          ) : directoryStructure && source?.metadata?.fileCount !== undefined ? (
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FolderOpen className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">{source.path || directoryStructure.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {source.metadata.fileCount} {source.metadata.fileCount === 1 ? 'file' : 'files'} detected
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={clearSelection}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : error ? (
            <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/50">
              <p className="text-sm text-destructive font-medium">Error</p>
              <p className="text-xs text-destructive/80 mt-1">{error}</p>
            </div>
          ) : (
            <div className="p-8 rounded-lg border-2 border-dashed border-border">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <FolderOpen className="w-8 h-8" />
                <div className="text-center">
                  <p className="font-medium">Waiting for project source</p>
                  <p className="text-sm">Listening to webhook at 127.0.0.1:8000/project-source</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

