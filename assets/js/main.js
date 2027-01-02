(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const header = document.querySelector('#siteHeader');
  const menuToggle = document.querySelector('#menuToggle');
  const primaryNav = document.querySelector('#primaryNav');
  const bookingDialog = document.querySelector('#bookingDialog');
  const bookingForm = document.querySelector('#bookingForm');
  const bookingService = document.querySelector('#bookingService');
  const bookingDate = document.querySelector('#bookingDate');
  const bookingResult = document.querySelector('#bookingResult');
  const bookingSummary = document.querySelector('#bookingSummary');
  const copyBooking = document.querySelector('#copyBooking');
  const lightbox = document.querySelector('#lightbox');
  const lightboxImage = document.querySelector('#lightboxImage');
  const lightboxCaption = document.querySelector('#lightboxCaption');
  const galleryButtons = [...document.querySelectorAll('[data-gallery]')];
  const galleryItems = galleryButtons.map((button) => ({
    src: button.querySelector('img')?.src || '',
    alt: button.querySelector('img')?.alt || '',
    caption: button.querySelector('span')?.textContent || ''
  }));
  let activeGalleryIndex = 0;
  let lastDialogTrigger = null;
  let latestBookingText = '';

  const setHeaderState = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  const closeMenu = () => {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    primaryNav.classList.remove('is-open');
  };

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Открыть меню' : 'Закрыть меню');
    primaryNav?.classList.toggle('is-open', !isOpen);
  });
  primaryNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const openBooking = (trigger, service = '') => {
    if (!bookingDialog) return;
    lastDialogTrigger = trigger || document.activeElement;
    if (service && bookingService) bookingService.value = service;
    bookingForm?.removeAttribute('hidden');
    if (bookingForm) bookingForm.hidden = false;
    if (bookingResult) bookingResult.hidden = true;
    if (typeof bookingDialog.showModal === 'function') bookingDialog.showModal();
    document.body.classList.add('dialog-open');
    bookingDialog.querySelector('input[name="name"]')?.focus();
  };

  document.querySelectorAll('[data-open-booking]').forEach((button) => {
    button.addEventListener('click', () => openBooking(button));
  });
  document.querySelectorAll('[data-service]').forEach((button) => {
    button.addEventListener('click', () => openBooking(button, button.dataset.service || ''));
  });
  document.querySelector('[data-close-dialog]')?.addEventListener('click', () => bookingDialog?.close());
  bookingDialog?.addEventListener('click', (event) => {
    if (event.target === bookingDialog) bookingDialog.close();
  });
  bookingDialog?.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    if (lastDialogTrigger instanceof HTMLElement) lastDialogTrigger.focus();
  });

  // Date field starts at today's local date.
  if (bookingDate) {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    bookingDate.min = localDate;
    bookingDate.value = localDate;
  }

  const normalizePhone = (value) => value.replace(/\D/g, '');
  const formatPhone = (value) => {
    let digits = normalizePhone(value);
    if (digits.startsWith('8')) digits = `7${digits.slice(1)}`;
    if (digits.startsWith('7')) digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (!digits) return '';
    const area = digits.slice(0, 3);
    const first = digits.slice(3, 6);
    const second = digits.slice(6, 8);
    const third = digits.slice(8, 10);
    return `+7 (${area}${area.length === 3 ? ')' : ''}${first ? ` ${first}` : ''}${second ? `-${second}` : ''}${third ? `-${third}` : ''}`;
  };
  const phoneInput = bookingForm?.querySelector('input[name="phone"]');
  phoneInput?.addEventListener('input', () => {
    const original = phoneInput.value;
    const formatted = formatPhone(original);
    phoneInput.value = formatted || original.replace(/[^\d+()\- ]/g, '');
  });

  bookingForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) return;
    const data = new FormData(bookingForm);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const service = String(data.get('service') || '').trim();
    const date = String(data.get('date') || '').trim();
    const comment = String(data.get('comment') || '').trim();
    const phoneDigits = normalizePhone(phone);
    if (name.length < 2) {
      bookingForm.querySelector('input[name="name"]')?.setCustomValidity('Введите имя не короче двух символов.');
      bookingForm.reportValidity();
      bookingForm.querySelector('input[name="name"]')?.setCustomValidity('');
      return;
    }
    if (phoneDigits.length < 10) {
      phoneInput?.setCustomValidity('Введите корректный номер телефона.');
      bookingForm.reportValidity();
      phoneInput?.setCustomValidity('');
      return;
    }
    latestBookingText = [
      'Демонстрационная заявка BLACK LABEL',
      `Имя: ${name}`,
      `Телефон: ${phone}`,
      `Услуга: ${service}`,
      `Дата: ${date}`,
      comment ? `Комментарий: ${comment}` : ''
    ].filter(Boolean).join('\n');
    bookingSummary.textContent = `Имя: ${name}\nТелефон: ${phone}\nУслуга: ${service}\nДата: ${date}${comment ? `\nКомментарий: ${comment}` : ''}`;
    bookingForm.hidden = true;
    bookingResult.hidden = false;
    bookingResult.querySelector('h3')?.focus();
  });

  copyBooking?.addEventListener('click', async () => {
    if (!latestBookingText) return;
    try {
      await navigator.clipboard.writeText(latestBookingText);
      copyBooking.textContent = 'Скопировано';
    } catch {
      copyBooking.textContent = 'Не удалось скопировать';
    }
  });

  const showGalleryItem = (index) => {
    if (!galleryItems.length) return;
    activeGalleryIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeGalleryIndex];
    lightboxImage.src = item.src;
    lightboxImage.alt = item.alt;
    lightboxCaption.textContent = item.caption;
  };
  galleryButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      showGalleryItem(index);
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
    });
  });
  document.querySelector('[data-close-lightbox]')?.addEventListener('click', () => lightbox?.close());
  document.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => showGalleryItem(activeGalleryIndex - 1));
  document.querySelector('[data-lightbox-next]')?.addEventListener('click', () => showGalleryItem(activeGalleryIndex + 1));
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') showGalleryItem(activeGalleryIndex - 1);
    if (event.key === 'ArrowRight') showGalleryItem(activeGalleryIndex + 1);
  });

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const year = document.querySelector('#currentYear');
  if (year) year.textContent = String(new Date().getFullYear());
})();
