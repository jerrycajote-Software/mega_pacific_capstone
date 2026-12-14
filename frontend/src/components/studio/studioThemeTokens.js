// Theme tokens supporting both Light Architectural Studio (default) and Dark Blueprint Studio modes
export const STUDIO_THEME_STORAGE_KEY = 'mega_pacific_studio_theme';

export const readStoredStudioTheme = () => {
  try {
    const saved = window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
  return 'light';
};

export const saveStoredStudioTheme = (mode) => {
  try {
    window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
};

export const getStudioThemeTokens = (isLightMode) => {
  if (isLightMode) {
    return {
      isLight: true,
      shellBg: '#eef2f6',
      canvasBg: '#e8edf4',
      canvasGradient: 'linear-gradient(180deg, #eef2f6 0%, #dde5ef 100%)',
      panelBg: '#ffffff',
      panelMutedBg: '#f8fafc',
      panelSubtleBg: '#f1f5f9',
      hudBg: 'rgba(255, 255, 255, 0.94)',
      overlayScrim: 'rgba(241, 245, 249, 0.86)',
      border: '#e2e8f0',
      borderStrong: '#cbd5e1',
      inkPrimary: '#0f172a',
      inkSecondary: '#475569',
      inkMuted: '#64748b',
      accent: '#1e3a8a',
      accentHover: '#172554',
      accentText: '#1e3a8a',
      accentTint: '#eff6ff',
      accentBorder: '#bfdbfe',
      successText: '#15803d',
      successBg: '#f0fdf4',
      successBorder: '#bbf7d0',
      warningText: '#b45309',
      warningBg: '#fffbeb',
      warningBorder: '#fde68a',
      dangerText: '#b91c1c',
      dangerBg: '#fef2f2',
      dangerBorder: '#fecaca',
      priceColor: '#1e3a8a',
      ambientIntensity: 1.0,
      hemisphereArgs: ['#ffffff', '#cbd5e1', 0.95],
      contactShadowOpacity: 0.34,
    };
  }

  return {
    isLight: false,
    shellBg: '#0b1120',
    canvasBg: '#131d31',
    canvasGradient: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
    panelBg: '#0f172a',
    panelMutedBg: '#162033',
    panelSubtleBg: 'rgba(30, 41, 59, 0.78)',
    hudBg: 'rgba(15, 23, 42, 0.9)',
    overlayScrim: 'rgba(11, 17, 32, 0.82)',
    border: 'rgba(255, 255, 255, 0.1)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    inkPrimary: '#f8fafc',
    inkSecondary: '#cbd5e1',
    inkMuted: '#94a3b8',
    accent: '#1e3a8a',
    accentHover: '#172554',
    accentText: '#93c5fd',
    accentTint: 'rgba(30, 58, 138, 0.42)',
    accentBorder: 'rgba(96, 165, 250, 0.45)',
    successText: '#4ade80',
    successBg: 'rgba(74, 222, 128, 0.15)',
    successBorder: 'rgba(74, 222, 128, 0.4)',
    warningText: '#fde047',
    warningBg: 'rgba(250, 204, 21, 0.14)',
    warningBorder: 'rgba(250, 204, 21, 0.35)',
    dangerText: '#fca5a5',
    dangerBg: 'rgba(127, 29, 29, 0.25)',
    dangerBorder: 'rgba(248, 113, 113, 0.45)',
    priceColor: '#93c5fd',
    ambientIntensity: 0.75,
    hemisphereArgs: ['#e2e8f0', '#334155', 0.8],
    contactShadowOpacity: 0.5,
  };
};
