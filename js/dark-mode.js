// =====================================================================
// Dark Mode & Theme Management
// =====================================================================

const THEME_STORAGE_KEY = 'ai_analyst_theme_v1';

const ThemeManager = {
  // Theme definitions
  themes: {
    light: {
      name: 'Light',
      primaryColor: '#2563eb',
      bgBody: '#f1f5f9',
      surface: '#ffffff',
      textMain: '#0f172a',
      textMuted: '#64748b',
      borderColor: '#e2e8f0',
      cardBg: '#ffffff',
      codeBlock: '#f1f5f9'
    },
    dark: {
      name: 'Dark',
      primaryColor: '#3b82f6',
      bgBody: '#0f172a',
      surface: '#1e293b',
      textMain: '#f1f5f9',
      textMuted: '#94a3b8',
      borderColor: '#334155',
      cardBg: '#1e293b',
      codeBlock: '#0f172a'
    }
  },

  currentTheme: 'light',

  /**
   * Initialize theme manager
   */
  init() {
    this.currentTheme = this.getSavedTheme();
    this.applyTheme(this.currentTheme);
    this.detectSystemPreference();
    this.setupThemeToggle();
  },

  /**
   * Get saved theme from localStorage or default
   */
  getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved && this.themes[saved]) return saved;
    } catch (e) { /* ignore */ }
    return 'light';
  },

  /**
   * Save theme preference
   */
  saveTheme(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (e) { /* ignore */ }
  },

  /**
   * Detect and apply system preference
   */
  detectSystemPreference() {
    if (this.currentTheme !== 'light' && this.currentTheme !== 'dark') {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.currentTheme = prefersDark ? 'dark' : 'light';
      this.applyTheme(this.currentTheme);
    }
  },

  /**
   * Apply theme to document
   */
  applyTheme(themeName) {
    if (!this.themes[themeName]) return;
    const theme = this.themes[themeName];

    // Update CSS variables
    Object.entries({
      '--primary-color': theme.primaryColor,
      '--primary-hover': this.shadeColor(theme.primaryColor, -15),
      '--primary-soft': this.hexToRgba(theme.primaryColor, 0.08),
      '--bg-body': theme.bgBody,
      '--surface': theme.surface,
      '--text-main': theme.textMain,
      '--text-muted': theme.textMuted,
      '--border-color': theme.borderColor,
      '--card-bg': theme.cardBg,
      '--code-block': theme.codeBlock
    }).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, value);
    });

    // Add/remove dark class
    if (themeName === 'dark') {
      document.documentElement.classList.add('dark-theme');
      document.body.classList.add('dark-theme');
    } else {
      document.documentElement.classList.remove('dark-theme');
      document.body.classList.remove('dark-theme');
    }

    this.currentTheme = themeName;
    this.saveTheme(themeName);
  },

  /**
   * Toggle between light and dark theme
   */
  toggle() {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme(newTheme);
    return newTheme;
  },

  /**
   * Setup theme toggle in UI
   */
  setupThemeToggle() {
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
      themeSelect.value = this.currentTheme;
      themeSelect.addEventListener('change', (e) => {
        this.applyTheme(e.target.value);
      });
    }

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const newTheme = this.toggle();
        const icon = themeToggleBtn.querySelector('i');
        if (icon) {
          icon.className = newTheme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-fill';
        }
      });
    }
  },

  /**
   * Shade a hex color
   */
  shadeColor(color, percent) {
    let R = parseInt(color.substring(1, 3), 16);
    let G = parseInt(color.substring(3, 5), 16);
    let B = parseInt(color.substring(5, 7), 16);

    R = parseInt(R * (100 + percent) / 100);
    G = parseInt(G * (100 + percent) / 100);
    B = parseInt(B * (100 + percent) / 100);

    R = (R < 255) ? R : 255;
    G = (G < 255) ? G : 255;
    B = (B < 255) ? B : 255;

    return '#' + [R, G, B].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  },

  /**
   * Convert hex to RGBA
   */
  hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
};

// Make ThemeManager globally accessible
window.ThemeManager = ThemeManager;

// Initialize on document ready (or immediately if already loaded)
console.log('[dark-mode] Script loaded, readyState:', document.readyState);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[dark-mode] DOMContentLoaded event fired');
    ThemeManager.init();
  });
} else {
  console.log('[dark-mode] Document already loaded, initializing now');
  ThemeManager.init();
}
