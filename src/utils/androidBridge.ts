export interface AndroidFocusShieldPlugin {
  setGuardState: (opts: { active: boolean; apps: string[] }) => Promise<{
    ok: boolean;
    active: boolean;
    count: number;
  }>;
  getStatus: () => Promise<{
    supported: boolean;
    accessibilityEnabled: boolean;
  }>;
  openAccessibilitySettings: () => Promise<{ ok: boolean }>;
  consumePendingSwats: () => Promise<{
    swats: { target: string; kind: 'app' | 'site'; at: number }[];
  }>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    Plugins?: {
      PurrDeskFocusShield?: AndroidFocusShieldPlugin;
    };
  };
}

export function getAndroidFocusShield(): AndroidFocusShieldPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as CapacitorWindow).Capacitor;
  return cap?.Plugins?.PurrDeskFocusShield ?? null;
}

export function isNativeAndroidApk(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as CapacitorWindow).Capacitor;
  return Boolean(cap?.Plugins?.PurrDeskFocusShield);
}
