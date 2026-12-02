/* Presentation semantics only. Financial state lives in app.js and combined.js. */
const navIcons = {
  explore: ['Product explorer', 'M3 4h18v12H3zM7 20h10M12 16v4'],
  review: ['Data reconciliation', 'M8 3H4v4m0-4 6 6m6 12h4v-4m0 4-6-6M14 4h6v7M4 13v7h7'],
  planner: ['Configuration planner', 'M4 3h16v18H4zM8 7h8M8 11h3M14 11h2M8 15h3M14 15h2'],
  suppliers: ['Supplier intelligence', 'M3 21V7l6-4v18M9 9h12v12M13 13h2M17 13h2M13 17h2M17 17h2'],
  scenario: ['Sourcing scenario', 'M4 19V5M4 19h16M7 15l4-5 4 3 6-8'],
};
function uiIcon(path) {
  return `<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const countBadge = document.querySelector('#pending');
for (const button of document.querySelectorAll('nav [data-view]')) {
  const [label, path] = navIcons[button.dataset.view];
  button.innerHTML = uiIcon(path) + `<span>${label}</span>`;
  if (button.dataset.view === 'review') button.append(countBadge);
}
document.querySelector('.brand').innerHTML = '<span class="brandmark">' + uiIcon('M5 5h14v14H5zM9 9h6v6H9z') + '</span><span>PartLens<span class="branddot">.</span></span>';
const iconObserver = new MutationObserver(() => {
  const element = document.querySelector('.particon');
  if (element && !element.querySelector('svg')) element.innerHTML = uiIcon('M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4');
});
iconObserver.observe(document.querySelector('#detail'), { childList: true, subtree: true });
const stateObserver = new MutationObserver(syncPressedStates);
stateObserver.observe(document.querySelector('main'), { attributes: true, attributeFilter: ['class'], subtree: true });
stateObserver.observe(document.querySelector('nav'), { attributes: true, attributeFilter: ['class'], subtree: true });
function syncPressedStates() {
  for (const button of document.querySelectorAll('[data-layer], [data-model], [data-catalog], [data-filter]')) {
    button.setAttribute('aria-pressed', String(button.classList.contains('active') || button.classList.contains('selected')));
  }
  for (const button of document.querySelectorAll('nav [data-view]')) {
    if (button.classList.contains('active')) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}
syncPressedStates();
document.querySelector('.particon').innerHTML = uiIcon('M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4');
// Announce the full count context rather than an isolated number.
const reviewStatus = document.createElement('span');
reviewStatus.className = 'sr-only';
reviewStatus.setAttribute('role', 'status');
reviewStatus.setAttribute('aria-atomic', 'true');
document.querySelector('nav').after(reviewStatus);
new MutationObserver(() => {
  reviewStatus.textContent = `${countBadge.textContent} part identity proposals require review.`;
}).observe(countBadge, { childList: true, characterData: true, subtree: true });
