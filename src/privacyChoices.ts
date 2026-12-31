// The site sets no cookies. These are the only optional things it does in a visitor's browser.
export interface PrivacyChoices {
  /** Load web fonts from Google, which sends the visitor's IP address to Google. */
  fonts: boolean;
  /** Remember, until the tab closes, that the announcement was closed. */
  popup: boolean;
}

export const POPUP_DISMISS_KEY = 'aura_program_popup_dismissed';
const KEY = 'aura_privacy_choices';
const FONTS_ID = 'google-fonts';
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..600&family=IBM+Plex+Mono:wght@400;500;600&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

/** Null until the visitor has decided. */
export function getPrivacyChoices(): PrivacyChoices | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return saved && { fonts: saved.fonts === true, popup: saved.popup === true };
  } catch {
    return null;
  }
}

export function applyFontChoice(allowed: boolean): void {
  const existing = document.getElementById(FONTS_ID);
  if (!allowed) existing?.remove();
  else if (!existing) {
    document.head.append(Object.assign(document.createElement('link'), { id: FONTS_ID, rel: 'stylesheet', href: FONTS_URL }));
  }
}

export function savePrivacyChoices(choices: PrivacyChoices): void {
  applyFontChoice(choices.fonts);
  try {
    localStorage.setItem(KEY, JSON.stringify(choices));
    if (!choices.popup) sessionStorage.removeItem(POPUP_DISMISS_KEY);
  } catch {
    // Storage is blocked: the choice still applies until the page is reloaded.
  }
}
