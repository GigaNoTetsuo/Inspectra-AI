import { Settings2, Package, FlaskConical } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ExecutionSettings as ExecutionSettingsType, VenvType, TestType, TEST_TYPE_INFO } from '@/types/inspectra';
import { cn } from '@/lib/utils';

interface ExecutionSettingsProps {
  settings: ExecutionSettingsType;
  onSettingsChange: (settings: ExecutionSettingsType) => void;
}

const VENV_OPTIONS: { value: VenvType; label: string; description: string }[] = [
  { value: 'none', label: 'None', description: 'No virtual environment' },
  { value: 'venv', label: 'venv', description: 'Python built-in venv' },
  { value: 'conda', label: 'Conda', description: 'Anaconda/Miniconda' },
  { value: 'poetry', label: 'Poetry', description: 'Poetry package manager' },
];

export function ExecutionSettings({ settings, onSettingsChange }: ExecutionSettingsProps) {
  const updateSettings = (updates: Partial<ExecutionSettingsType>) => {
    onSettingsChange({ ...settings, ...updates });
  };

  const showVenvName = settings.venvType !== 'none';

  return (
    <div className="space-y-6">
      {/* Test Type Selection */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-muted-foreground" />
          Test Type
        </Label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(TEST_TYPE_INFO) as TestType[]).map((type) => {
            const info = TEST_TYPE_INFO[type];
            const isSelected = settings.testType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => updateSettings({ testType: type })}
                className={cn(
                  'flex flex-col items-start gap-2 p-4 rounded-lg border-2 transition-all text-left',
                  'hover:border-primary/50 hover:bg-primary/5',
                  isSelected
                    ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                    : 'border-border bg-secondary/50'
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{info.icon}</span>
                  <span className="font-semibold text-sm">{info.name}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {info.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="venv-type" className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-muted-foreground" />
            Virtual Environment Type
          </Label>
          <Select
            value={settings.venvType}
            onValueChange={(v) => updateSettings({ venvType: v as VenvType })}
          >
            <SelectTrigger id="venv-type" className="bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VENV_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex flex-col">
                    <span className="font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className={cn('space-y-2 transition-opacity', !showVenvName && 'opacity-50')}>
          <Label htmlFor="venv-name">Environment Name</Label>
          <Input
            id="venv-name"
            type="text"
            value={settings.venvName}
            onChange={(e) => updateSettings({ venvName: e.target.value })}
            placeholder={settings.venvType === 'venv' ? '.venv' : 'my-env'}
            disabled={!showVenvName}
            className="bg-secondary border-border font-mono text-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Package className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-sm">Install Dependencies</p>
            <p className="text-xs text-muted-foreground">
              Automatically install project dependencies before analysis
            </p>
          </div>
        </div>
        <Switch
          checked={settings.installDependencies}
          onCheckedChange={(checked) => updateSettings({ installDependencies: checked })}
        />
      </div>
    </div>
  );
}
