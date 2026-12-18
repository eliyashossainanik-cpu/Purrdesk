export interface PurrDeskDesktopAPI {
  isDesktopApp: boolean;
  platform: string;
  setGuardState: (payload: {
    active: boolean;
    strict: boolean;
    apps: string[];
  }) => Promise<{ ok: boolean; supported: boolean; count: number }>;
  onAppSwatted: (callback: (appName: string) => void) => () => void;
}

declare global {
  interface Window {
    purrdeskDesktop?: PurrDeskDesktopAPI;
  }
}

export {};
