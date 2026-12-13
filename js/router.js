export const REPORT_TABS = [
  'snapshot',
  'activity',
  'contributors',
  'docs',
  'health',
  'security',
  'issues'
];

function resolveTabFromHash() {
  const hash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  return REPORT_TABS.includes(hash) ? hash : 'snapshot';
}

export function initTabs({ onTabChange }) {
  const tabButtons = Array.from(document.querySelectorAll('[data-tab]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));

  function activate(tabId, updateHash = true) {
    const target = REPORT_TABS.includes(tabId) ? tabId : 'snapshot';

    for (const btn of tabButtons) {
      const selected = btn.dataset.tab === target;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    }

    for (const panel of tabPanels) {
      panel.classList.toggle('active', panel.dataset.tabPanel === target);
    }

    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }

    if (typeof onTabChange === 'function') {
      onTabChange(target);
    }
  }

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      activate(btn.dataset.tab, true);
    });
  }

  window.addEventListener('hashchange', () => {
    activate(resolveTabFromHash(), false);
  });

  const initialTab = resolveTabFromHash();
  activate(initialTab, false);
  return initialTab;
}
