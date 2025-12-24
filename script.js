(() => {
  const navLinks = Array.from(document.querySelectorAll('.mini-nav a'));
  const sections = Array.from(document.querySelectorAll('main[id], section[id]'));
  const overlay = document.querySelector('[data-post-overlay]');
  const openPostButtons = Array.from(document.querySelectorAll('[data-open-post]'));
  const closePostButtons = Array.from(document.querySelectorAll('[data-close-post]'));
  const postForm = document.querySelector('[data-post-form]');
  const postSectionSelect = document.querySelector('[data-post-section]');
  const postPhotoInput = document.querySelector('[data-post-photo]');
  const memoryFeed = document.querySelector('[data-memory-feed]');
  const kidFeed = document.querySelector('[data-kid-feed]');
  const scrollButtons = Array.from(document.querySelectorAll('[data-scroll-target]'));
  const photoViewer = document.querySelector('[data-photo-viewer]');
  const photoViewerInner = document.querySelector('.photo-viewer-inner');
  const photoViewerImg = document.querySelector('[data-viewer-image]');
  const photoViewerCaption = document.querySelector('[data-viewer-caption]');
  const closePhotoButton = document.querySelector('[data-close-photo]');
  const storageKey = 'momPosts';

  document.documentElement.classList.add('js-ready');

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      const target = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', target === id);
    });
  }

  function observeSections() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    }, { threshold: 0.35 });

    sections.forEach((section) => observer.observe(section));
  }

  function toggleOverlay(show, sectionPref) {
    if (!overlay) return;
    overlay.classList.toggle('visible', show);
    overlay.setAttribute('aria-hidden', String(!show));
    if (show) {
      if (sectionPref && postSectionSelect) postSectionSelect.value = sectionPref;
      const firstInput = postForm?.querySelector('input, select, textarea');
      firstInput?.focus();
    } else {
      openPostButtons[0]?.focus();
    }
  }

  function createPostCard({ section, kid, title, date, description, image }, isUser = false) {
    const feed = section === 'kids' ? kidFeed : memoryFeed;
    if (!feed) return;

    feed.querySelector('.empty-state')?.remove();

    const card = document.createElement('article');
    card.className = 'post-card';
    if (isUser) card.dataset.userPost = 'true';
    card.dataset.section = section;
    card.dataset.kid = kid || '';
    card.dataset.title = title;
    card.dataset.date = date;
    card.dataset.description = description;

    let imageEl;
    if (image) {
      imageEl = document.createElement('img');
      imageEl.className = 'post-image';
      imageEl.src = image;
      imageEl.alt = `Photo for ${kid || 'memory'}`;
      imageEl.loading = 'lazy';
    } else {
      imageEl = document.createElement('div');
      imageEl.className = 'post-image placeholder';
      imageEl.textContent = 'Photo placeholder';
      imageEl.setAttribute('aria-hidden', 'true');
    }

    const body = document.createElement('div');
    body.className = 'post-body';

    const meta = document.createElement('div');
    meta.className = 'post-meta';

    const nameEl = document.createElement('span');
    nameEl.className = 'meta-name';
    nameEl.textContent = kid || 'Family';

    const sectionEl = document.createElement('span');
    sectionEl.className = 'meta-section';
    sectionEl.textContent = section === 'kids' ? 'Her Kids' : 'Memory Shelf';

    const dateEl = document.createElement('span');
    dateEl.className = 'meta-date';
    dateEl.textContent = date;

    meta.append(nameEl, sectionEl, dateEl);

    const titleEl = document.createElement('h3');
    titleEl.textContent = title;

    const descEl = document.createElement('p');
    descEl.textContent = description;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'button ghost small delete-button';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deletePost(card));

    body.append(meta, titleEl, descEl, deleteBtn);
    card.append(imageEl, body);
    feed.prepend(card);
  }

  function loadPosts() {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return;
      const posts = JSON.parse(stored);
      if (!Array.isArray(posts)) return;
      posts.forEach((post) => createPostCard(post, true));
    } catch (error) {
      console.error('Unable to load posts', error);
    }
    ensureEmptyState();
  }

  function savePosts(posts) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(posts));
    } catch (error) {
      console.error('Unable to save posts', error);
    }
  }

  function ensureEmptyState() {
    const addEmpty = (feed) => {
      if (!feed) return;
      const hasPost = feed.querySelector('.post-card');
      const existing = feed.querySelector('.empty-state');
      if (hasPost) {
        existing?.remove();
      } else if (!existing) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'No posts yet. Add one to begin.';
        feed.appendChild(empty);
      }
    };
    addEmpty(memoryFeed);
    addEmpty(kidFeed);
  }

  function deletePost(card) {
    const section = card.dataset.section;
    const kid = card.dataset.kid;
    const title = card.dataset.title;
    const date = card.dataset.date;
    const description = card.dataset.description;
    if (!section || !title || !date || !description) {
      card.remove();
      ensureEmptyState();
      return;
    }
    try {
      const stored = localStorage.getItem(storageKey);
      const posts = stored ? JSON.parse(stored) : [];
      const filtered = posts.filter(
        (p) =>
          !(
            p.section === section &&
            p.kid === kid &&
            p.title === title &&
            p.date === date &&
            p.description === description
          )
      );
      savePosts(filtered);
    } catch (error) {
      console.error('Unable to delete post', error);
    }
    card.remove();
    ensureEmptyState();
  }

  function addPost(post) {
    let posts = [];
    try {
      const existing = localStorage.getItem(storageKey);
      if (existing) {
        const parsed = JSON.parse(existing);
        if (Array.isArray(parsed)) posts = parsed;
      }
      posts.unshift(post);
      savePosts(posts);
    } catch (error) {
      console.error('Unable to update posts', error);
    }
    createPostCard(post, true);
    ensureEmptyState();
  }

  function handlePostSubmit(event) {
    event.preventDefault();
    const formData = new FormData(postForm);
    const section = formData.get('section') === 'kids' ? 'kids' : 'memory';
    const kid = (formData.get('kid') || '').toString().trim();
    const title = (formData.get('title') || '').toString().trim();
    const date = (formData.get('date') || '').toString().trim();
    const description = (formData.get('description') || '').toString().trim();

    if (!kid || !title || !date || !description) return;

    const file = postPhotoInput?.files?.[0];
    const finalize = (imageDataUrl = '') => {
      addPost({ section, kid, title, date, description, image: imageDataUrl });
      postForm.reset();
      postSectionSelect.value = section;
      toggleOverlay(false);
    };

    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        finalize(dataUrl);
      };
      reader.readAsDataURL(file);
    } else {
      finalize();
    }
  }

  function openPhotoViewer(src, caption) {
    if (!photoViewer || !photoViewerImg || !src) return;
    photoViewerImg.src = src;
    if (photoViewerCaption) {
      photoViewerCaption.textContent = caption || '';
    }
    photoViewer.classList.add('visible');
    photoViewer.setAttribute('aria-hidden', 'false');
  }

  function closePhotoViewer() {
    if (!photoViewer) return;
    photoViewer.classList.remove('visible');
    photoViewer.setAttribute('aria-hidden', 'true');
    if (photoViewerImg) photoViewerImg.src = '';
    if (photoViewerCaption) photoViewerCaption.textContent = '';
  }

  function clearPosts(event) {
    event.preventDefault();
    const confirmed = window.confirm('Clear all local posts? This only affects this browser.');
    if (!confirmed) return;
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.error('Unable to clear posts', error);
    }
    document.querySelectorAll('[data-user-post]').forEach((node) => node.remove());
    ensureEmptyState();
  }

  function bindEvents() {
    openPostButtons.forEach((btn) =>
      btn.addEventListener('click', () => toggleOverlay(true, btn.dataset.section))
    );
    closePostButtons.forEach((btn) => btn.addEventListener('click', () => toggleOverlay(false)));
    overlay?.addEventListener('click', (event) => {
      if (event.target === overlay) toggleOverlay(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && overlay?.classList.contains('visible')) {
        toggleOverlay(false);
      }
      if (event.key === 'Escape' && photoViewer?.classList.contains('visible')) {
        closePhotoViewer();
      }
    });
    postForm?.addEventListener('submit', handlePostSubmit);
    navLinks.forEach((link) =>
      link.addEventListener('click', () => setActiveNav(link.getAttribute('href').replace('#', '')))
    );
    scrollButtons.forEach((btn) =>
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.scrollTarget;
        const dir = btn.dataset.dir === 'prev' ? -1 : 1;
        if (!targetId) return;
        const container = document.getElementById(targetId);
        if (!container) return;
        const amount = container.clientWidth * 0.9 * dir;
        container.scrollBy({ left: amount, behavior: 'smooth' });
      })
    );

    // Photo viewer close button
    if (closePhotoButton) {
      closePhotoButton.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        closePhotoViewer();
      });
    }

    // Photo viewer backdrop click to close
    if (photoViewer) {
      photoViewer.addEventListener('click', function(e) {
        if (e.target === photoViewer) {
          closePhotoViewer();
        }
      });
    }

    // Prevent clicks on inner content from closing viewer
    if (photoViewerInner) {
      photoViewerInner.addEventListener('click', function(e) {
        e.stopPropagation();
      });
    }

    // Image click handler to open viewer
    document.addEventListener('click', function(e) {
      if (photoViewer && photoViewer.classList.contains('visible')) return;

      const target = e.target;

      if (target.tagName === 'IMG' && target.classList.contains('post-image')) {
        if (target.classList.contains('placeholder')) return;

        let card = target.parentElement;
        let searchCount = 0;
        while (card && !card.classList.contains('post-card') && searchCount < 10) {
          card = card.parentElement;
          searchCount++;
        }

        if (card) {
          const title = card.getAttribute('data-title') || '';
          const kid = card.getAttribute('data-kid') || 'Family';
          const date = card.getAttribute('data-date') || '';
          const caption = title + ' — ' + kid + ' (' + date + ')';
          openPhotoViewer(target.src, caption);
        }
      }
    });
  }

  function init() {
    observeSections();
    loadPosts();
    bindEvents();
  }

  init();
})();
