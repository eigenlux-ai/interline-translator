// Native details and normal links keep the whole picker usable without scripts.
const picker = document.querySelector('.language-switcher');
const trigger = picker.querySelector('summary');
const languages = [...picker.querySelectorAll('a[data-locale]')];
const step = document.documentElement.dir === 'rtl' ? -1 : 1;

// Skip fading links during keyboard navigation while keeping closed locales searchable.
new MutationObserver(() => {
  for (const link of languages) link.tabIndex = picker.open ? 0 : -1;
}).observe(picker, { attributeFilter: ['open'] });

function updateLanguageLinks() {
  for (const link of languages) {
    const target = new URL(link.href);
    target.search = window.location.search;
    target.searchParams.set('lang', link.dataset.locale);
    target.hash = window.location.hash;
    link.href = target.href;
  }
}

updateLanguageLinks();
window.addEventListener('hashchange', updateLanguageLinks);
window.addEventListener('popstate', updateLanguageLinks);
function dismiss(event) {
  if (picker.open && !picker.contains(event.target)) picker.open = false;
}
document.addEventListener('click', dismiss);
document.addEventListener('focusin', dismiss);
picker.addEventListener('keydown', (event) => {
  if (!picker.open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    picker.open = false;
    trigger.focus();
    return;
  }
  const current = languages.indexOf(event.target);
  const index = Math.max(0, current);
  const next = {
    Home: 0,
    End: languages.length - 1,
    ArrowDown: current < 0 ? 0 : index + 2,
    ArrowUp: current < 0 ? languages.length - 1 : index - 2,
    ArrowLeft: index - step,
    ArrowRight: index + step,
  }[event.key];
  if (next !== undefined) {
    event.preventDefault();
    languages[(next + languages.length) % languages.length].focus();
  }
});

// Keep all feature panels readable without JavaScript; enhance to accessible tabs.
const tabList = document.querySelector('.experience-tabs');
const tabs = [...document.querySelectorAll('.experience-tab')];
const panels = [...document.querySelectorAll('.experience-panel')];
let panelResize;

function activateTab(index, focus = false) {
  const panel = panels[index];
  const stack = panel.parentElement;
  const resize = panel.hidden && matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const from = resize && stack.getBoundingClientRect().height;
  if (panel.hidden) {
    panelResize?.cancel();
    stack.classList.add('has-switched');
  }
  tabList.style.setProperty('--tab-offset', `${index * step * 100}%`);
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].inert = i !== index;
    panels[i].hidden = i !== index;
  });

  // The screenshots have different aspect ratios. Move the next section without stretching them.
  if (from) {
    const to = panel.getBoundingClientRect().height;
    if (from !== to) {
      panelResize = stack.animate(
        { gridTemplateRows: [`${from}px`, `${to}px`] },
        { duration: 260, easing: getComputedStyle(stack).getPropertyValue('--ease-out') }
      );
    }
  }
  if (focus) tabs[index].focus();
}

if (tabList && tabs.length === panels.length && tabs.length > 0) {
  tabList.style.setProperty('--tab-width', `${100 / tabs.length}%`);
  tabList.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].tabIndex = 0;
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      activateTab(index);
    });
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + step + tabs.length) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - step + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (event.key === ' ') next = index;
      if (next !== undefined) {
        event.preventDefault();
        activateTab(next, true);
      }
    });
  });
  const hashPanel = () => panels.findIndex((panel) => `#${panel.id}` === window.location.hash);
  activateTab(Math.max(0, hashPanel()));
  window.addEventListener('hashchange', () => {
    const index = hashPanel();
    if (index >= 0) activateTab(index);
  });
}
