(() => {
  const bar = document.querySelector('.bar');
  const menu = bar.querySelector('.menu');
  const nav = bar.querySelector('nav');
  const links = [...nav.querySelectorAll('a')];

  function toggleMenu(open) {
    bar.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
    menu.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    if (open) nav.querySelector('[aria-current]').focus({ preventScroll: true });
  }

  menu.addEventListener('click', () => toggleMenu(!bar.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (bar.classList.contains('expanded') && !menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('expanded')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  bar.addEventListener('focusout', event => {
    if (event.relatedTarget && !bar.contains(event.relatedTarget)) toggleMenu(false);
  });
  const works = document.querySelector('#game');
  const download = document.querySelector('#download');
  const guide = document.querySelector('#guide');
  let current;
  function updateNav() {
    const headerBottom = Math.max(0, bar.getBoundingClientRect().bottom);
    const start = headerBottom + 64;
    const workTop = works.getBoundingClientRect().top;
    const downloadTop = download.getBoundingClientRect().top;
    const guideTop = guide.getBoundingClientRect().top;
    const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
    const target = location.hash.startsWith('#work-') ? '#game' : location.hash;
    let active = workTop <= start ? '#game' : '#top';
    // Several anchors can land at the same scroll position on tall screens.
    if (atEnd && scrollY <= 1) {
      active = links.some(link => link.hash === target) ? target : '#top';
    } else if (atEnd && target === '#game' && workTop >= headerBottom - 1) {
      active = '#game';
    } else if (downloadTop <= start || atEnd) {
      const inGuide = guideTop === downloadTop ? target === '#guide'
        : guideTop <= start || (atEnd && target !== '#download');
      active = inGuide ? '#guide' : '#download';
    }
    bar.classList.toggle('scrolled', scrollY > 8);
    if (current === active) return;
    current = active;
    for (const link of links) {
      if (link.hash === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('hashchange', updateNav);
  window.addEventListener('resize', updateNav);
  // Text zoom and opening a guide can change the layout without a window resize.
  if ('ResizeObserver' in window) {
    const layout = new ResizeObserver(() => {
      if (!menu.offsetWidth && bar.classList.contains('expanded')) toggleMenu(false);
      updateNav();
    });
    layout.observe(menu);
    layout.observe(document.body);
  }
  updateNav();

  document.querySelectorAll('[data-dialog]').forEach(button => {
    button.addEventListener('click', () => {
      const dialog = document.getElementById(button.dataset.dialog);
      button.closest('dialog')?.close();
      dialog.querySelectorAll('[data-src]').forEach(image => {
        image.src = image.dataset.src;
        delete image.dataset.src;
      });
      const message = dialog.querySelector('[role="status"]');
      if (message) message.textContent = '';
      dialog.showModal();
    });
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });

  const nativeShare = document.querySelector('#native-share');
  if (navigator.share) {
    nativeShare.hidden = false;
    nativeShare.addEventListener('click', async () => {
      try {
        await navigator.share({ title: document.title, url: document.querySelector('link[rel=canonical]').href });
      } catch (error) {
        if (error.name !== 'AbortError') {
          document.querySelector('#share [role=status]').textContent = '请复制上方链接分享';
        }
      }
    });
  }

  // Keep the value selectable when clipboard permission is unavailable.
  let feedbackTimer;
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      const feedback = button.closest('dialog')?.querySelector('[role="status"]') || document.querySelector('#status');
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        feedback.textContent = '已复制';
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(button.querySelector('b,code,span') || button);
        selection.removeAllRanges();
        selection.addRange(range);
        feedback.textContent = '请手动复制选中的内容';
      }
      if (feedback.id === 'status') {
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 2200);
      }
    });
  });
})();
