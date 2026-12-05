// Centralized storytelling & personalization configuration with safe localStorage persistence

const STORAGE_KEY = 'night_stars_custom_config_v1';

export const DEFAULT_STORY_CONFIG = {
  mainHeading: 'A Night Under The Stars',
  subtitle: 'A quiet moment beneath the moonlight',
  specialDate: '',

  characterLabels: {
    boy: '',
    girl: '',
    show: true,
  },

  hiddenStar: {
    label: 'A Quiet Star',
    message: 'Some nights become memories that stay with us forever.',
  },

  memoryPoints: {
    moon: {
      label: 'Beneath the Moon',
      message: 'Some moments are beautiful without needing words.',
    },
    fireflies: {
      label: 'Among the Fireflies',
      message: 'Even the smallest lights can make the darkest night beautiful.',
    },
    hill: {
      label: 'On the Grassy Hill',
      message: 'Sometimes, just sitting together is enough.',
    },
  },

  constellation: {
    completedMessage: 'A quiet constellation, connected under the same sky.',
  },

  finalMessage: {
    heading: 'For You, Under These Stars',
    message:
      'No matter how busy the days get or how quiet the night feels, I hope you always look up and remember how peaceful it is to simply share this sky together.',
    closeLabel: 'Return to the Night',
  },
};

export function cloneDefaultConfig() {
  return JSON.parse(JSON.stringify(DEFAULT_STORY_CONFIG));
}

/**
 * Formats an optional date string (YYYY-MM-DD or valid date) elegantly.
 * Returns '' for empty or invalid dates.
 */
export function formatSpecialDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  // Parse YYYY-MM-DD as local date to avoid timezone day-shift
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let dateObj;
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    dateObj = new Date(year, month, day);
    if (dateObj.getFullYear() !== year || dateObj.getMonth() !== month || dateObj.getDate() !== day) {
      return '';
    }
  } else {
    dateObj = new Date(trimmed);
  }

  if (Number.isNaN(dateObj.getTime())) return '';

  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function mergeConfig(raw) {
  const base = cloneDefaultConfig();
  if (!raw || typeof raw !== 'object') return base;

  const str = (v, fallback, max = 300) =>
    typeof v === 'string' ? v.trim().slice(0, max) : fallback;

  if (typeof raw.mainHeading === 'string' && raw.mainHeading.trim()) {
    base.mainHeading = str(raw.mainHeading, base.mainHeading, 80);
  }
  if (typeof raw.subtitle === 'string') {
    base.subtitle = str(raw.subtitle, base.subtitle, 120);
  }
  if (typeof raw.specialDate === 'string') {
    base.specialDate = str(raw.specialDate, '', 40);
  }

  if (raw.characterLabels && typeof raw.characterLabels === 'object') {
    base.characterLabels.boy = str(raw.characterLabels.boy, '', 32);
    base.characterLabels.girl = str(raw.characterLabels.girl, '', 32);
    if (typeof raw.characterLabels.show === 'boolean') {
      base.characterLabels.show = raw.characterLabels.show;
    }
  }

  if (raw.hiddenStar && typeof raw.hiddenStar === 'object' && raw.hiddenStar.message?.trim()) {
    base.hiddenStar.message = str(raw.hiddenStar.message, base.hiddenStar.message, 260);
  }

  if (raw.memoryPoints && typeof raw.memoryPoints === 'object') {
    for (const k of ['moon', 'fireflies', 'hill']) {
      const m = raw.memoryPoints[k];
      if (m && typeof m === 'object' && typeof m.message === 'string' && m.message.trim()) {
        base.memoryPoints[k].message = str(m.message, base.memoryPoints[k].message, 260);
      }
    }
  }

  if (raw.finalMessage && typeof raw.finalMessage === 'object') {
    if (typeof raw.finalMessage.heading === 'string' && raw.finalMessage.heading.trim()) {
      base.finalMessage.heading = str(raw.finalMessage.heading, base.finalMessage.heading, 100);
    }
    if (typeof raw.finalMessage.message === 'string' && raw.finalMessage.message.trim()) {
      base.finalMessage.message = str(raw.finalMessage.message, base.finalMessage.message, 600);
    }
  }

  return base;
}

export function loadActiveConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultConfig();
    return mergeConfig(JSON.parse(raw));
  } catch {
    return cloneDefaultConfig();
  }
}

export function saveCustomConfig(config) {
  const clean = mergeConfig(config);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return clean;
}

export function resetCustomConfig() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return cloneDefaultConfig();
}
