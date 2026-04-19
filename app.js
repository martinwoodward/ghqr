/* OctoQR — vanilla JS QR code generator
 * Supports URL/text, Wi-Fi network, and vCard payloads.
 */
(function () {
  'use strict';

  // ---- Centre logo image ----
  const GH_MARK_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#24292f">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
      </svg>`
    );

  // Octicons globe-24 — used for non-GitHub URLs
  const GLOBE_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#24292f">
        <path d="M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1Zm3.241 10.5v-.001c-.1-2.708-.992-4.904-1.89-6.452a13.919 13.919 0 0 0-1.304-1.88L12 3.11l-.047.059c-.354.425-.828 1.06-1.304 1.88-.898 1.547-1.79 3.743-1.89 6.451Zm-12.728 0h4.745c.1-3.037 1.1-5.49 2.093-7.204.39-.672.78-1.233 1.119-1.673C6.11 3.329 2.746 7 2.513 11.5Zm18.974 0C21.254 7 17.89 3.329 13.53 2.623c.339.44.729 1.001 1.119 1.673.993 1.714 1.993 4.167 2.093 7.204ZM8.787 13c.182 2.478 1.02 4.5 1.862 5.953.382.661.818 1.29 1.304 1.88l.047.057.047-.059c.354-.425.828-1.06 1.304-1.88.842-1.451 1.679-3.471 1.862-5.951Zm-1.504 0H2.552a9.505 9.505 0 0 0 7.918 8.377 15.773 15.773 0 0 1-1.119-1.673C8.413 18.085 7.47 15.807 7.283 13Zm9.434 0c-.186 2.807-1.13 5.085-2.068 6.704-.39.672-.78 1.233-1.118 1.673A9.506 9.506 0 0 0 21.447 13Z"/>
      </svg>`
    );

  // MDI wifi — used for Wi-Fi QR codes
  const WIFI_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#24292f">
        <path d="M12,21L15.6,16.2C14.6,15.45 13.35,15 12,15C10.65,15 9.4,15.45 8.4,16.2L12,21M12,3C7.95,3 4.21,4.34 1.2,6.6L3,9C5.5,7.12 8.62,6 12,6C15.38,6 18.5,7.12 21,9L22.8,6.6C19.79,4.34 16.05,3 12,3M12,9C9.3,9 6.81,9.89 4.8,11.4L6.6,13.8C8.1,12.67 9.97,12 12,12C14.03,12 15.9,12.67 17.4,13.8L19.2,11.4C17.19,9.89 14.7,9 12,9Z"/>
      </svg>`
    );

  // ---- QR style presets ----
  const COMMON = {
    margin: 16,
    qrOptions: { typeNumber: 0, mode: 'Byte', errorCorrectionLevel: 'Q' },
    imageOptions: { hideBackgroundDots: true, imageSize: 0.5, margin: 5 },
    backgroundOptions: { color: '#ffffff' },
    image: GH_MARK_SVG,
  };

  const THEMES = {
    COLOURED: {
      ...COMMON,
      dotsOptions: { type: 'square', color: '#30c464' },
      cornersSquareOptions: { type: 'square', color: '#216e39' },
      cornersDotOptions: { type: 'square', color: '#216e39' },
    },
    BW: {
      ...COMMON,
      dotsOptions: { type: 'square', color: '#24292f' },
      cornersSquareOptions: { type: 'square', color: '#24292f' },
      cornersDotOptions: { type: '', color: '#24292f' },
    },
  };

  // ---- Element references ----
  const $ = (sel) => document.querySelector(sel);
  const typeSelect = $('#qr-type');
  const typeCaption = $('#type-caption');
  const themeSelect = $('#theme-input');
  const sizeInput = $('#size-input');
  const formatSelect = $('#format-input');
  const canvasEl = $('#qr-canvas');
  const downloadBtn = $('#download-btn');
  const errorText = $('#error-text');
  const fieldGroups = document.querySelectorAll('[data-fields]');
  const handleInput = $('#vc-handle');
  const handleStatus = $('#vc-handle-status');

  // Display size for the on-page preview (download size is independent)
  const PREVIEW_SIZE = 380;

  // ---- vCard state ----
  const VCARD_STORAGE_KEY = 'octoqr.vcard.v1';
  const URL_STORAGE_KEY = 'octoqr.url.v1';
  const WIFI_STORAGE_KEY = 'octoqr.wifi.v1';
  // Currently-known avatar URL for the vCard subject (used for centre logo + PHOTO)
  let currentAvatarUrl = null;
  // Detected timezone from the GitHub profile, if any (rare; falls back to browser TZ)
  let currentProfileTz = null;

  function browserTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
      return '';
    }
  }

  // ---- QR instance ----
  const qr = new QRCodeStyling({
    ...THEMES.COLOURED,
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    data: 'https://gh.io/',
  });
  qr.append(canvasEl);

  // ---- Payload builders ----
  function escapeWifi(value) {
    // Per WIFI: format, escape \ ; , " : characters
    return String(value || '').replace(/([\\;,":])/g, '\\$1');
  }

  function buildWifiPayload() {
    const ssid = $('#wifi-ssid').value.trim();
    const password = $('#wifi-password').value;
    const enc = $('#wifi-encryption').value;
    const hidden = $('#wifi-hidden').checked;

    if (!ssid) return { ok: false, error: 'Please enter a network name (SSID).' };

    const t = enc === 'nopass' ? 'nopass' : enc;
    const parts = [`T:${t}`, `S:${escapeWifi(ssid)}`];
    if (enc !== 'nopass') parts.push(`P:${escapeWifi(password)}`);
    if (hidden) parts.push('H:true');
    return { ok: true, data: `WIFI:${parts.join(';')};;` };
  }

  function vcEscape(value) {
    return String(value || '').replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n');
  }

  function buildVcardPayload() {
    const handle = $('#vc-handle').value.trim();
    const first = $('#vc-first').value.trim();
    const last = $('#vc-last').value.trim();
    const org = $('#vc-org').value.trim();
    const title = $('#vc-title').value.trim();
    const phone = $('#vc-phone').value.trim();
    const email = $('#vc-email').value.trim();
    let url = $('#vc-url').value.trim();
    const address = $('#vc-address').value.trim();
    const note = $('#vc-note').value.trim();

    if (!first && !last && !org && !email && !phone && !handle) {
      return {
        ok: false,
        error:
          'Please enter a GitHub handle or fill in at least a name, organization, email or phone.',
      };
    }

    // If no website set, default to the user's GitHub page when we have a handle.
    if (!url && handle) url = `https://github.com/${handle}`;

    const tz = currentProfileTz || browserTimezone();

    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${vcEscape(last)};${vcEscape(first)};;;`,
      `FN:${vcEscape([first, last].filter(Boolean).join(' '))}`,
    ];
    if (org) lines.push(`ORG:${vcEscape(org)}`);
    if (title) lines.push(`TITLE:${vcEscape(title)}`);
    if (phone) lines.push(`TEL;TYPE=CELL:${vcEscape(phone)}`);
    if (email) lines.push(`EMAIL;TYPE=INTERNET:${vcEscape(email)}`);
    if (url) lines.push(`URL:${vcEscape(url)}`);
    if (address) lines.push(`ADR;TYPE=WORK:;;${vcEscape(address)};;;;`);
    if (currentAvatarUrl) lines.push(`PHOTO;VALUE=URI:${vcEscape(currentAvatarUrl)}`);
    if (tz) lines.push(`TZ:${vcEscape(tz)}`);
    if (handle) lines.push(`X-SOCIALPROFILE;TYPE=GitHub:https://github.com/${vcEscape(handle)}`);
    if (note) lines.push(`NOTE:${vcEscape(note)}`);
    lines.push('END:VCARD');
    return { ok: true, data: lines.join('\n') };
  }

  function buildUrlPayload() {
    const value = $('#url-input').value.trim();
    if (!value) return { ok: false, error: 'Please enter a URL or some text.' };
    return { ok: true, data: value };
  }

  function buildPayload() {
    switch (typeSelect.value) {
      case 'wifi':
        return buildWifiPayload();
      case 'vcard':
        return buildVcardPayload();
      default:
        return buildUrlPayload();
    }
  }

  // ---- Rendering ----
  function showError(msg) {
    if (msg) {
      errorText.textContent = msg;
      errorText.classList.remove('hidden');
    } else {
      errorText.textContent = '';
      errorText.classList.add('hidden');
    }
  }

  // Returns true if the URL points at gh.io, github.com, or a github.com subdomain.
  function isGitHubUrl(value) {
    if (!value) return false;
    let host;
    try {
      host = new URL(value).hostname.toLowerCase();
    } catch (e) {
      return false;
    }
    if (host === 'gh.io' || host.endsWith('.gh.io')) return true;
    if (host === 'github.com' || host.endsWith('.github.com')) return true;
    return false;
  }

  // Choose centre image based on the active content type and value.
  function centreImage() {
    const t = typeSelect.value;
    if (t === 'vcard') return currentAvatarUrl || GH_MARK_SVG;
    if (t === 'wifi') return WIFI_SVG;
    // url / text
    return isGitHubUrl($('#url-input').value.trim()) ? GH_MARK_SVG : GLOBE_SVG;
  }

  function render() {
    const result = buildPayload();
    const themeKey = themeSelect.value === 'BW' ? 'BW' : 'COLOURED';
    const theme = THEMES[themeKey];
    const image = centreImage();

    if (!result.ok) {
      showError(result.error);
      // Keep something rendered so the canvas isn't empty/broken
      qr.update({
        ...theme,
        image,
        width: PREVIEW_SIZE,
        height: PREVIEW_SIZE,
        data: ' ',
      });
      return;
    }

    showError(null);
    qr.update({
      ...theme,
      image,
      width: PREVIEW_SIZE,
      height: PREVIEW_SIZE,
      data: result.data,
    });
  }

  // Debounced re-render on input changes
  let debounceId = null;
  function scheduleRender() {
    clearTimeout(debounceId);
    debounceId = setTimeout(render, 60);
  }

  // ---- Form behaviour ----
  function syncVisibleFields() {
    const t = typeSelect.value;
    fieldGroups.forEach((g) => {
      g.classList.toggle('hidden', g.dataset.fields !== t);
    });
    typeCaption.textContent = {
      url: 'Any URL or text — not limited to gh.io links.',
      wifi: 'Generates a Wi-Fi join code that most modern phones can scan.',
      vcard: 'Generates a vCard 3.0 contact card.',
    }[t];
  }

  typeSelect.addEventListener('change', () => {
    if (typeSelect.value === 'vcard') {
      onEnterVcard();
    } else {
      // Switching away from vCard — restore GitHub mark as centre logo.
      currentAvatarUrl = null;
    }
    syncVisibleFields();
    scheduleRender();
  });
  themeSelect.addEventListener('change', scheduleRender);

  // Re-render on every input across the form
  document.getElementById('qr-form').addEventListener('input', (e) => {
    const id = e.target && e.target.id;
    if (typeSelect.value === 'vcard' && id && id.startsWith('vc-')) {
      saveVcardState();
    } else if (typeSelect.value === 'url' && id === 'url-input') {
      saveUrlState();
    } else if (typeSelect.value === 'wifi' && id && id.startsWith('wifi-')) {
      saveWifiState();
    }
    scheduleRender();
  });

  // Checkboxes don't fire 'input' events on every browser the same way — also catch 'change'.
  document.getElementById('wifi-hidden').addEventListener('change', () => {
    saveWifiState();
    scheduleRender();
  });

  // ---- URL ↔ localStorage ----
  function saveUrlState() {
    try {
      localStorage.setItem(URL_STORAGE_KEY, JSON.stringify({ value: $('#url-input').value }));
    } catch (e) {
      /* ignore */
    }
  }
  function loadUrlState() {
    try {
      const raw = localStorage.getItem(URL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // ---- Wi-Fi ↔ localStorage ----
  const WIFI_FIELD_IDS = ['wifi-ssid', 'wifi-password', 'wifi-encryption'];
  function readWifiForm() {
    const out = {};
    WIFI_FIELD_IDS.forEach((id) => (out[id] = document.getElementById(id).value));
    out['wifi-hidden'] = document.getElementById('wifi-hidden').checked;
    return out;
  }
  function writeWifiForm(state) {
    if (!state) return;
    WIFI_FIELD_IDS.forEach((id) => {
      if (typeof state[id] === 'string') document.getElementById(id).value = state[id];
    });
    if (typeof state['wifi-hidden'] === 'boolean') {
      document.getElementById('wifi-hidden').checked = state['wifi-hidden'];
    }
  }
  function saveWifiState() {
    try {
      localStorage.setItem(WIFI_STORAGE_KEY, JSON.stringify(readWifiForm()));
    } catch (e) {
      /* ignore */
    }
  }
  function loadWifiState() {
    try {
      const raw = localStorage.getItem(WIFI_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // ---- vCard ↔ localStorage ----
  const VCARD_FIELD_IDS = [
    'vc-handle',
    'vc-first',
    'vc-last',
    'vc-org',
    'vc-title',
    'vc-phone',
    'vc-email',
    'vc-url',
    'vc-address',
    'vc-note',
  ];

  function readVcardForm() {
    const out = {};
    VCARD_FIELD_IDS.forEach((id) => (out[id] = document.getElementById(id).value));
    out.avatarUrl = currentAvatarUrl || '';
    out.profileTz = currentProfileTz || '';
    return out;
  }

  function writeVcardForm(state) {
    if (!state) return;
    VCARD_FIELD_IDS.forEach((id) => {
      if (typeof state[id] === 'string') document.getElementById(id).value = state[id];
    });
    currentAvatarUrl = state.avatarUrl || null;
    currentProfileTz = state.profileTz || null;
  }

  function saveVcardState() {
    try {
      localStorage.setItem(VCARD_STORAGE_KEY, JSON.stringify(readVcardForm()));
    } catch (e) {
      /* ignore quota/SecurityError */
    }
  }

  function loadVcardState() {
    try {
      const raw = localStorage.getItem(VCARD_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // ---- GitHub profile lookup ----
  let lookupSeq = 0;
  let lookupDebounceId = null;

  function setLookupStatus(text, kind) {
    handleStatus.textContent = text || '';
    handleStatus.classList.remove('is-ok', 'is-error');
    if (kind) handleStatus.classList.add(`is-${kind}`);
  }

  function splitName(fullName) {
    const trimmed = (fullName || '').trim();
    if (!trimmed) return { first: '', last: '' };
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return { first: parts[0], last: '' };
    return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] };
  }

  function firstSentence(text) {
    if (!text) return '';
    const t = text.replace(/\s+/g, ' ').trim();
    const m = t.match(/^(.+?[.!?])(\s|$)/);
    return (m ? m[1] : t).trim();
  }

  function applyProfile(profile) {
    const { first, last } = splitName(profile.name);
    if (first) document.getElementById('vc-first').value = first;
    if (last) document.getElementById('vc-last').value = last;

    if (profile.company) {
      document.getElementById('vc-org').value = String(profile.company).replace(/^@/, '').trim();
    }
    if (profile.email) {
      document.getElementById('vc-email').value = profile.email;
    }

    // Title from first sentence of bio
    const title = firstSentence(profile.bio);
    if (title) document.getElementById('vc-title').value = title;

    // Website: profile.blog if present, otherwise fall back to github.com/<login>
    let website = (profile.blog || '').trim();
    if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
    if (!website && profile.login) website = `https://github.com/${profile.login}`;
    if (website) document.getElementById('vc-url').value = website;

    currentAvatarUrl = profile.avatar_url || null;
    // GitHub user API doesn't expose a timezone field, so leave for browser fallback.
    currentProfileTz = null;
    saveVcardState();
  }

  async function lookupHandle(handle) {
    const cleaned = String(handle || '').trim().replace(/^@/, '');
    if (!cleaned) {
      setLookupStatus('', null);
      return;
    }
    if (!/^[A-Za-z0-9-]{1,39}$/.test(cleaned)) {
      setLookupStatus('Invalid handle', 'error');
      return;
    }

    const seq = ++lookupSeq;
    setLookupStatus('Looking up…', null);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(cleaned)}`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (seq !== lookupSeq) return; // stale response
      if (res.status === 404) {
        setLookupStatus('User not found', 'error');
        return;
      }
      if (!res.ok) {
        setLookupStatus(`Lookup failed (${res.status})`, 'error');
        return;
      }
      const profile = await res.json();
      if (seq !== lookupSeq) return;
      applyProfile(profile);
      setLookupStatus('✓ Profile loaded', 'ok');
      scheduleRender();
    } catch (e) {
      if (seq !== lookupSeq) return;
      setLookupStatus('Network error', 'error');
    }
  }

  handleInput.addEventListener('input', () => {
    clearTimeout(lookupDebounceId);
    const v = handleInput.value.trim();
    if (!v) {
      setLookupStatus('', null);
      return;
    }
    setLookupStatus('Waiting…', null);
    lookupDebounceId = setTimeout(() => lookupHandle(v), 600);
  });
  handleInput.addEventListener('blur', () => {
    clearTimeout(lookupDebounceId);
    if (handleInput.value.trim()) lookupHandle(handleInput.value);
  });

  // Called when user switches to vCard
  function onEnterVcard() {
    const saved = loadVcardState();
    if (saved) {
      writeVcardForm(saved);
    } else {
      // First-ever use: default to mona and run a lookup.
      handleInput.value = 'mona';
      lookupHandle('mona');
    }
  }

  // ---- Download ----
  downloadBtn.addEventListener('click', () => {
    const result = buildPayload();
    if (!result.ok) {
      showError(result.error);
      return;
    }
    const themeKey = themeSelect.value === 'BW' ? 'BW' : 'COLOURED';
    const theme = THEMES[themeKey];
    const size = Math.max(200, Math.min(2000, parseInt(sizeInput.value, 10) || 800));
    const ext = (formatSelect.value || 'png').toLowerCase();

    // Build a one-off QR at the requested download size and export it.
    const exportQR = new QRCodeStyling({
      ...theme,
      image: centreImage(),
      width: size,
      height: size,
      data: result.data,
      imageOptions: {
        ...theme.imageOptions,
        margin: size > 600 ? 15 : 5,
      },
    });
    const filenameBase = {
      url: 'octoqr-url',
      wifi: 'octoqr-wifi',
      vcard: 'octoqr-vcard',
    }[typeSelect.value];
    exportQR.download({ name: filenameBase, extension: ext });
  });

  // ---- Init ----
  // Restore persisted state for each type up front.
  const savedUrl = loadUrlState();
  if (savedUrl && typeof savedUrl.value === 'string') $('#url-input').value = savedUrl.value;
  const savedWifi = loadWifiState();
  if (savedWifi) writeWifiForm(savedWifi);
  const savedAtBoot = loadVcardState();
  if (savedAtBoot) writeVcardForm(savedAtBoot);
  if (typeSelect.value === 'vcard') onEnterVcard();
  syncVisibleFields();
  render();
})();
