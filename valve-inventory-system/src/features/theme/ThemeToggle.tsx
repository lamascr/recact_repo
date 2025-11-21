import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { Button } from '@/components/ui';

export function ThemeToggle() {
  const { theme, effectiveTheme, setTheme, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
      <Button
        variant={theme === 'light' ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setTheme('light')}
        className="h-8 w-8 p-0"
        title="Tema claro"
      >
        <Sun className="h-4 w-4" />
      </Button>
      <Button
        variant={theme === 'system' ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setTheme('system')}
        className="h-8 w-8 p-0"
        title="Tema del sistema"
      >
        <Monitor className="h-4 w-4" />
      </Button>
      <Button
        variant={theme === 'dark' ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setTheme('dark')}
        className="h-8 w-8 p-0"
        title="Tema oscuro"
      >
        <Moon className="h-4 w-4" />
      </Button>
    </div>
  );
}

// Componente simple de toggle (switch)
export function ThemeSwitch() {
  const { effectiveTheme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      className="h-10 w-10 p-0 rounded-full"
      title={effectiveTheme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}
    >
      {effectiveTheme === 'light' ? (
        <Moon className="h-5 w-5" />
      ) : (
        <Sun className="h-5 w-5" />
      )}
    </Button>
  );
}
