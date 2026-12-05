/* ==========================================================================
   Loftus Engineering — Vanilla JS Core Engine
   Repo: shokubaiclaw/loftuseng | Domain: loftuseng.com
   Handles: Theme Persistence, Theme-Bound Asset Sync, Horizontal Mobile Nav,
            Graceful CAD Fallbacks, and Consultation Brief Generator
   ========================================================================== */

(function () {
  const THEME_KEY = 'loftus-theme';
  const htmlEl = document.documentElement;

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch (_) {
      return 'dark';
    }
  }

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) {
      // Ignore storage restrictions in private browsing
    }
    syncThemeUI(theme);
    syncThemeMedia(theme);
  }

  function syncThemeUI(theme) {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;
    const nextLabel = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
    toggleBtn.textContent = nextLabel;
    toggleBtn.setAttribute('aria-label', `Switch to ${nextLabel}`);
    toggleBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
  }

  function syncThemeMedia(theme) {
    // Swap theme-bound images (e.g., Loftus_Hero_Dark.jpg <-> Loftus_Hero_Light.jpg)
    document.querySelectorAll('img[data-dark-src][data-light-src]').forEach((img) => {
      const targetSrc = theme === 'light' ? img.dataset.lightSrc : img.dataset.darkSrc;
      if (targetSrc && img.getAttribute('src') !== targetSrc) {
        img.setAttribute('src', targetSrc);
      }
    });

    // Swap dynamic captions if present
    document.querySelectorAll('[data-caption-dark][data-caption-light]').forEach((el) => {
      el.textContent = theme === 'light' ? el.dataset.captionLight : el.dataset.captionDark;
    });
  }

  function initActiveNavLink() {
    const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.nav-links a').forEach((link) => {
      const href = (link.getAttribute('href') || '').toLowerCase();
      if (href === currentFile || (currentFile === '' && href === 'index.html')) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  function initMobileMenu() {
    const btn = document.getElementById('mobile-nav-toggle');
    const navList = document.getElementById('primary-nav-links');
    if (!btn || !navList) return;

    btn.addEventListener('click', () => {
      const isOpen = navList.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? '✕ Close' : '☰ Menu';
    });
  }

  function initAssetFallbacks() {
    document.querySelectorAll('img[data-fallback-title]').forEach((img) => {
      img.addEventListener('error', () => {
        if (img.dataset.fallbackApplied === '1') return;
        img.dataset.fallbackApplied = '1';

        const box = document.createElement('div');
        box.className = 'asset-fallback-box';

        const tag = document.createElement('span');
        tag.className = 'asset-fallback-tag';
        tag.textContent = img.dataset.fallbackTag || 'CAD SCHEMATIC PLATE';

        const title = document.createElement('strong');
        title.className = 'asset-fallback-title';
        title.textContent = img.dataset.fallbackTitle;

        const fileNote = document.createElement('span');
        fileNote.className = 'asset-fallback-file';
        fileNote.textContent = img.getAttribute('src') || 'Asset pending upload';

        box.appendChild(tag);
        box.appendChild(title);
        box.appendChild(fileNote);
        img.replaceWith(box);
      });
    });
  }

  function initContactBriefForm() {
    const form = document.getElementById('loftus-consult-form');
    if (!form) return;

    const outputBox = document.getElementById('brief-output');
    const briefPre = document.getElementById('brief-preview');
    const copyBtn = document.getElementById('copy-brief-btn');
    const downloadBtn = document.getElementById('download-brief-btn');
    let latestBriefText = '';

    form.addEventListener('submit', (evt) => {
      evt.preventDefault();

      const contactName = document.getElementById('contact-name').value.trim();
      const company = document.getElementById('contact-company').value.trim() || '[Not Provided]';
      const phone = document.getElementById('contact-phone').value.trim();
      const serviceType = document.getElementById('service-scope').value;
      const siteLocation = document.getElementById('site-location').value.trim();
      const timeline = document.getElementById('target-timeline').value;
      const notes = document.getElementById('project-notes').value.trim() || '[No additional scope notes]';

      if (!contactName || !phone || !siteLocation) {
        return;
      }

      const timestamp = new Date().toISOString().split('T')[0];
      latestBriefText = [
        'LOFTUS ENGINEERING — COMMERCIAL PROJECT INQUIRY BRIEF',
        '=====================================================',
        `Date Generated: ${timestamp}`,
        'Dispatch Desk:  (443) 598-6970 | Crownsville, MD',
        '',
        `Primary Contact: ${contactName}`,
        `Organization:    ${company}`,
        `Callback Phone:  ${phone}`,
        `Site Location:   ${siteLocation}`,
        `Primary Scope:   ${serviceType}`,
        `Target Window:   ${timeline}`,
        '',
        'Technical Notes & Site Conditions:',
        notes
      ].join('\n');

      briefPre.textContent = latestBriefText;
      outputBox.classList.add('active');
      outputBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!latestBriefText) return;
        try {
          await navigator.clipboard.writeText(latestBriefText);
          copyBtn.textContent = 'Copied to Clipboard';
          setTimeout(() => {
            copyBtn.textContent = 'Copy Project Brief';
          }, 2200);
        } catch (_) {
          copyBtn.textContent = 'Select & Copy Manually';
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        if (!latestBriefText) return;
        const blob = new Blob([latestBriefText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Loftus_Engineering_Project_Brief.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }
  }

  // Apply saved theme immediately before full DOM paint
  const initialTheme = getSavedTheme();
  htmlEl.setAttribute('data-theme', initialTheme);

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(initialTheme);
    initActiveNavLink();
    initMobileMenu();
    initAssetFallbacks();
    initContactBriefForm();

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const nextTheme = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
      });
    }
  });
})();
