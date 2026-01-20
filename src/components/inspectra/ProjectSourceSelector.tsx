import { useState, useRef } from 'react';
import { Github, FolderOpen, Upload, X, FileCode2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProjectSource, ProjectSourceType } from '@/types/inspectra';
import { cn } from '@/lib/utils';

interface ProjectSourceSelectorProps {
  source: ProjectSource | null;
  onSourceChange: (source: ProjectSource | null) => void;
}

export function ProjectSourceSelector({ source, onSourceChange }: ProjectSourceSelectorProps) {
  const [activeTab, setActiveTab] = useState<ProjectSourceType | null>(source?.type || null);
  const [githubUrl, setGithubUrl] = useState(source?.type === 'github' ? source.path : '');
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(
    source?.type === 'local' ? source.metadata?.files || null : null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTabChange = (tab: ProjectSourceType) => {
    if (activeTab === tab) {
      setActiveTab(null);
      onSourceChange(null);
    } else {
      setActiveTab(tab);
      if (tab === 'github' && githubUrl) {
        updateGithubSource(githubUrl);
      } else if (tab === 'local' && selectedFiles) {
        updateLocalSource(selectedFiles);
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

  const updateLocalSource = (files: FileList | null) => {
    setSelectedFiles(files);
    if (files && files.length > 0) {
      onSourceChange({
        type: 'local',
        path: files[0].webkitRelativePath?.split('/')[0] || 'uploaded-project',
        metadata: { files },
      });
    } else {
      onSourceChange(null);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const clearSelection = () => {
    setSelectedFiles(null);
    setGithubUrl('');
    onSourceChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
          <input
            ref={fileInputRef}
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            onChange={(e) => updateLocalSource(e.target.files)}
            className="hidden"
          />
          
          {selectedFiles && selectedFiles.length > 0 ? (
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FolderOpen className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">{source?.path}</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedFiles.length} files selected
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={clearSelection}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <button
              onClick={handleFileSelect}
              className="w-full p-8 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center gap-3 text-muted-foreground hover:text-foreground"
            >
              <Upload className="w-8 h-8" />
              <div className="text-center">
                <p className="font-medium">Click to select a directory</p>
                <p className="text-sm">Upload your project folder for analysis</p>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

declare module 'react' {
  interface InputHTMLAttributes<T> extends HTMLAttributes<T> {
    webkitdirectory?: string;
    directory?: string;
  }
}
