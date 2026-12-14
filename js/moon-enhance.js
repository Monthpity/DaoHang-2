/* Moon Home · interaction layer
 * Lightweight vanilla JavaScript; no framework or external runtime required.
 */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth in-page navigation, kept globally for the existing navigation links.
  window.heoWeb = {
    showMenu() { $('#body')?.classList.add('show-menu'); },
    hideMenu() { $('#body')?.classList.remove('show-menu'); },
    scrollTo(id) {
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      this.hideMenu();
    }
  };
  window.scrollToTopWithAnimation = () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });

  // Add interaction controls without changing existing page content or project URLs.
  const navRight = $('.nav-right');
  if (navRight) {
    const tools = document.createElement('div');
    tools.className = 'moon-nav-tools';
    tools.innerHTML = `
      <button class="moon-icon-button" type="button" data-open-search aria-label="搜索项目" title="搜索项目（Ctrl / ⌘ + K）"><i class="fas fa-search" aria-hidden="true"></i></button>
      <button class="moon-icon-button" type="button" data-toggle-theme aria-label="切换主题" title="切换明暗主题"><i class="fas fa-moon" aria-hidden="true"></i></button>`;
    navRight.insertBefore(tools, $('#nav-menu'));
  }

  const progress = document.createElement('div');
  progress.className = 'moon-progress';
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);

  const backTop = document.createElement('button');
  backTop.className = 'moon-backtop';
  backTop.type = 'button';
  backTop.setAttribute('aria-label', '返回顶部');
  backTop.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
  document.body.appendChild(backTop);
  backTop.addEventListener('click', window.scrollToTopWithAnimation);

  // Search palette: searches visible project links and section headings.
  const searchLayer = document.createElement('div');
  searchLayer.className = 'moon-search-layer';
  searchLayer.setAttribute('aria-hidden', 'true');
  searchLayer.innerHTML = `
    <section class="moon-search-panel" role="dialog" aria-modal="true" aria-label="站内搜索">
      <div class="moon-search-heading"><span><i class="fas fa-star"></i> 探索 Moon 的世界</span><button type="button" data-close-search aria-label="关闭搜索">×</button></div>
      <label class="moon-search-input-wrap"><i class="fas fa-search"></i><input type="search" placeholder="搜索项目、工具或内容…" autocomplete="off" aria-label="搜索项目"></label>
      <div class="moon-search-hint">输入关键词查找内容 <kbd>ESC</kbd> 关闭</div>
      <div class="moon-search-results" role="listbox" aria-label="搜索结果"></div>
    </section>`;
  document.body.appendChild(searchLayer);
  const searchInput = $('input', searchLayer);
  const resultsBox = $('.moon-search-results', searchLayer);
  const searchable = $$('a[href]').filter(a => {
    const label = (a.textContent || '').trim();
    return label && !a.closest('.nav, .menu-list') && !/^javascript:/i.test(a.getAttribute('href') || '');
  });
  const searchItems = searchable.map(a => ({
    title: (a.textContent || '').replace(/\s+/g, ' ').trim(),
    url: a.href,
    section: a.closest('[id]')?.id || 'Moon',
    external: a.target === '_blank'
  })).filter((item, index, arr) => arr.findIndex(other => other.url === item.url && other.title === item.title) === index);

  function renderResults(query = '') {
    const q = query.trim().toLowerCase();
    const matches = searchItems.filter(item => !q || `${item.title} ${item.section} ${item.url}`.toLowerCase().includes(q)).slice(0, 12);
    resultsBox.innerHTML = matches.length ? matches.map((item, index) => `
      <a class="moon-search-result" href="${item.url.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" ${item.external ? 'target="_blank" rel="noopener noreferrer"' : ''} role="option">
        <span class="moon-result-icon"><i class="fas fa-external-link-alt"></i></span>
        <span class="moon-result-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.section)}</small></span>
        <kbd>${index + 1}</kbd>
      </a>`).join('') : '<p class="moon-search-empty">没有找到相关内容，换个关键词试试吧。</p>';
  }
  function escapeHTML(value) { return value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
  function openSearch() {
    searchLayer.classList.add('is-open');
    searchLayer.setAttribute('aria-hidden', 'false');
    renderResults(searchInput.value);
    document.body.classList.add('moon-modal-open');
    window.setTimeout(() => searchInput.focus(), 30);
  }
  function closeSearch() {
    searchLayer.classList.remove('is-open');
    searchLayer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('moon-modal-open');
  }
  $('[data-open-search]')?.addEventListener('click', openSearch);
  $('[data-close-search]')?.addEventListener('click', closeSearch);
  searchLayer.addEventListener('click', event => { if (event.target === searchLayer) closeSearch(); });
  searchInput.addEventListener('input', () => renderResults(searchInput.value));
  searchLayer.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeSearch();
    if (event.key === 'Enter') $('.moon-search-result', resultsBox)?.click();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); }
    if (event.key === 'Escape' && searchLayer.classList.contains('is-open')) closeSearch();
  });

  // Theme preference is saved locally; the default stays aligned with the original light page.
  const themeButton = $('[data-toggle-theme]');
  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem('moon-theme') || 'light'; } catch (_) { /* Storage may be disabled by browser privacy settings. */ }
  if (savedTheme === 'dark') document.documentElement.dataset.theme = 'dark';
  function updateThemeIcon() {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (themeButton) themeButton.innerHTML = `<i class="fas ${dark ? 'fa-sun' : 'fa-moon'}" aria-hidden="true"></i>`;
    themeButton?.setAttribute('aria-label', dark ? '切换浅色主题' : '切换深色主题');
  }
  updateThemeIcon();
  themeButton?.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('moon-theme', dark ? 'dark' : 'light'); } catch (_) { /* Theme still works for the current page. */ }
    updateThemeIcon();
  });

  // Scroll progress, reveal-on-scroll and card tilt.
  const revealTargets = $$('.first-stack, .avatar-discription, .product-banner, .product-group, .special-card, .footer');
  revealTargets.forEach((element, index) => {
    element.classList.add('moon-reveal');
    if (index % 3 === 1) element.classList.add('moon-reveal-delay');
  });
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(element => observer.observe(element));
  } else revealTargets.forEach(element => element.classList.add('is-visible'));

  const tiltCards = $$('.group-item, .special-card, .product-banner');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion) {
    tiltCards.forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--pointer-x', `${x * 100}%`);
        card.style.setProperty('--pointer-y', `${y * 100}%`);
      });
    });
  }

  let ticking = false;
  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    $('.moon-progress span').style.transform = `scaleX(${max > 0 ? scrollTop / max : 0})`;
    backTop.classList.toggle('is-visible', scrollTop > 420);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { window.requestAnimationFrame(updateScrollUI); ticking = true; }
  }, { passive: true });
  updateScrollUI();

  // Mobile menu button and menu links.
  $('#nav-menu')?.addEventListener('click', () => {
    $('#body')?.classList.toggle('show-menu');
  });
  $('.menu-list')?.addEventListener('click', event => {
    if (event.target.closest('a')) window.heoWeb.hideMenu();
  });
  document.addEventListener('click', event => {
    const menu = $('.menu-list');
    const trigger = $('#nav-menu');
    if ($('#body')?.classList.contains('show-menu') && menu && !menu.contains(event.target) && !trigger?.contains(event.target)) window.heoWeb.hideMenu();
  });

  // Subtle pointer glow follows the cursor on larger screens only.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion) {
    let pointerFrame = 0;
    document.addEventListener('pointermove', event => {
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--moon-pointer-x', `${event.clientX}px`);
        document.documentElement.style.setProperty('--moon-pointer-y', `${event.clientY}px`);
        pointerFrame = 0;
      });
    }, { passive: true });
  }
})();
