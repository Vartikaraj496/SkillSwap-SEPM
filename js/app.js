/**
 * SkillSwap - Shared Application Shell, Components & Modals
 * Renders consistent header, footer, theme toggle, toasts, avatar markup,
 * student cards, profile detail modal, and learning request modal.
 */
(function (window) {
  'use strict';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    if (!name) return 'SS';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderAvatar(user, sizeClass) {
    const size = sizeClass || 'avatar-md';
    if (!user) {
      return `<div class="avatar ${size}" style="background:#6D28D9;">SS</div>`;
    }
    if (user.avatar) {
      return `<div class="avatar ${size}"><img src="${escapeHtml(user.avatar)}" alt="${escapeHtml(user.fullName)}" /></div>`;
    }
    const bg = user.avatarColor || '#6D28D9';
    return `<div class="avatar ${size}" style="background:${escapeHtml(bg)};">${escapeHtml(getInitials(user.fullName))}</div>`;
  }

  function showToast(message, type) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type || 'info'}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(16px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    window.SkillSwapStorage.setTheme(t);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = t === 'dark'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  }

  function getCurrentPageName() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    return path.toLowerCase();
  }

  function renderNavbar() {
    const header = document.getElementById('site-header');
    if (!header) return;

    const currentUser = window.SkillSwapStorage.getCurrentUser();
    const page = getCurrentPageName();
    const isAdmin = currentUser && currentUser.role === 'admin';

    const navItems = [
      { href: 'index.html', label: 'Home' },
      { href: 'explore.html', label: 'Explore Skills' }
    ];

    if (currentUser) {
      navItems.push(
        { href: 'dashboard.html', label: 'Dashboard' },
        { href: 'requests.html', label: 'Requests' },
        { href: 'profile.html', label: 'My Profile' }
      );
    }

    if (isAdmin) {
      navItems.push({ href: 'admin.html', label: 'Admin' });
    } else {
      navItems.push({ href: 'admin.html', label: 'Admin Demo' });
    }

    const linksHtml = navItems.map(item => {
      const active = page === item.href || (page === '' && item.href === 'index.html');
      return `<a href="${item.href}" class="nav-link ${active ? 'active' : ''}">${escapeHtml(item.label)}</a>`;
    }).join('');

    const authActionsHtml = currentUser
      ? `
        <div class="notif-wrapper">
          <button type="button" id="notif-toggle-btn" class="icon-btn" aria-label="Notifications" aria-expanded="false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            <span id="notif-badge" class="notif-badge"></span>
          </button>
          <div id="notif-panel" class="notif-panel" role="dialog" aria-label="Notifications">
            <div class="notif-panel-header">
              <h3>Notifications</h3>
              <div class="notif-panel-actions">
                <button type="button" id="notif-mark-all" class="notif-mark-all-btn">Mark all read</button>
                <button type="button" id="notif-close-btn" class="modal-close" style="width:28px;height:28px;font-size:0.9rem;" aria-label="Close notifications">&times;</button>
              </div>
            </div>
            <div id="notif-panel-list" class="notif-panel-list"></div>
          </div>
        </div>
        <a href="${isAdmin ? 'admin.html' : 'profile.html'}" class="user-pill" title="${escapeHtml(currentUser.fullName)}">
          ${renderAvatar(currentUser, 'avatar-xs')}
          <span class="user-pill-name">${escapeHtml(currentUser.fullName.split(' ')[0])}</span>
        </a>
        <button type="button" id="nav-logout-btn" class="btn btn-secondary btn-sm">Logout</button>
      `
      : `
        <a href="login.html" class="btn btn-secondary btn-sm">Log In</a>
        <a href="register.html" class="btn btn-primary btn-sm">Get Started</a>
      `;

    header.innerHTML = `
      <div class="container navbar">
        <a href="index.html" class="brand-logo">
          <span class="brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 9h14l-4-4"/><path d="M19 15H5l4 4"/>
            </svg>
          </span>
          <span class="brand-text">Skill<span>Swap</span></span>
        </a>

        <nav id="main-nav-links" class="nav-links" aria-label="Primary navigation">
          ${linksHtml}
        </nav>

        <div class="nav-actions">
          <button type="button" id="theme-toggle-btn" class="icon-btn" title="Toggle Light/Dark Mode"></button>
          ${authActionsHtml}
          <button type="button" id="mobile-menu-btn" class="icon-btn mobile-menu-btn" aria-label="Toggle Menu" aria-expanded="false">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
        </div>
      </div>
    `;

    // Wire Theme Toggle
    applyTheme(window.SkillSwapStorage.getTheme());
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark');
      });
    }

    // Wire Mobile Menu
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('main-nav-links');
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener('click', () => {
        const open = navLinks.classList.toggle('is-open');
        mobileBtn.setAttribute('aria-expanded', String(open));
      });
    }

    // Wire Logout
    const logoutBtn = document.getElementById('nav-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        window.SkillSwapStorage.setSession(null);
        showToast('You have been logged out.', 'info');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 350);
      });
    }

    // Wire Notifications
    if (window.SkillSwapNotifications) {
      window.SkillSwapNotifications.initNotificationUI();
    }
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="footer-brand">
              <span class="brand-mark" style="width:32px;height:32px;border-radius:9px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 9h14l-4-4"/><path d="M19 15H5l4 4"/>
                </svg>
              </span>
              SkillSwap
            </div>
            <p class="footer-desc">
              Learn Together, Grow Together. A free peer-to-peer student skill exchange community empowering college learners to trade knowledge without paid courses.
            </p>
          </div>
          <div class="footer-col">
            <h4>Platform</h4>
            <ul>
              <li><a href="explore.html">Explore Skills</a></li>
              <li><a href="dashboard.html">Student Dashboard</a></li>
              <li><a href="requests.html">Learning Requests</a></li>
              <li><a href="profile.html">My Profile</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Get Started</h4>
            <ul>
              <li><a href="register.html">Create Student Account</a></li>
              <li><a href="login.html">Student Login</a></li>
              <li><a href="index.html#how-it-works">How It Works</a></li>
              <li><a href="admin.html">Admin Demo Console</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>About &amp; Contact</h4>
            <ul>
              <li>Campus Community Project</li>
              <li>Email: hello@skillswap.edu</li>
              <li>100% Client-Side LocalStorage Prototype</li>
              <li>Built with HTML5, CSS3 &amp; Vanilla JS</li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} SkillSwap &ndash; Learn Together, Grow Together.</span>
          <span>Peer-to-Peer Campus Learning Network</span>
        </div>
      </div>
    `;
  }

  /**
   * Ensure shared modals (Profile Detail Modal & Connect Request Modal) exist in DOM.
   */
  function ensureSharedModals() {
    if (!document.getElementById('connect-modal-backdrop')) {
      const connectModal = document.createElement('div');
      connectModal.id = 'connect-modal-backdrop';
      connectModal.className = 'modal-backdrop';
      connectModal.innerHTML = `
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="connect-modal-title">
          <div class="modal-header">
            <h2 id="connect-modal-title">Send Learning Request</h2>
            <button type="button" class="modal-close" data-close-modal="connect-modal-backdrop">&times;</button>
          </div>
          <div id="connect-modal-body"></div>
        </div>
      `;
      document.body.appendChild(connectModal);
    }

    if (!document.getElementById('student-profile-modal-backdrop')) {
      const profileModal = document.createElement('div');
      profileModal.id = 'student-profile-modal-backdrop';
      profileModal.className = 'modal-backdrop';
      profileModal.innerHTML = `
        <div class="modal-dialog" style="max-width:620px;" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
          <div class="modal-header">
            <h2 id="student-modal-title">Student Profile</h2>
            <button type="button" class="modal-close" data-close-modal="student-profile-modal-backdrop">&times;</button>
          </div>
          <div id="student-profile-modal-body"></div>
        </div>
      `;
      document.body.appendChild(profileModal);
    }

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          const target = document.getElementById(btn.getAttribute('data-close-modal'));
          if (target) target.classList.remove('is-open');
        });
      }
    });

    ['connect-modal-backdrop', 'student-profile-modal-backdrop'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('click', (e) => {
          if (e.target === el) el.classList.remove('is-open');
        });
      }
    });
  }

  function renderStarsHtml(rating) {
    const rounded = Math.round(rating);
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += i <= rounded ? '&#9733;' : '&#9734;';
    }
    return `<span class="stars-display" aria-label="${rating} out of 5 stars">${html}</span>`;
  }

  /**
   * Open Student Full Profile & Reviews Modal
   */
  function openStudentProfileModal(studentId) {
    ensureSharedModals();
    const storage = window.SkillSwapStorage;
    const student = storage.getUserById(studentId);
    if (!student) return;

    const currentUser = storage.getCurrentUser();
    const match = currentUser && currentUser.id !== student.id
      ? window.SkillSwapMatching.computeMatch(currentUser, student)
      : null;
    const ratingStats = storage.getUserRatingStats(student.id);

    const reviewsHtml = ratingStats.reviews.length === 0
      ? '<p style="color:var(--text-muted);font-size:0.88rem;">No reviews yet. Be the first to exchange skills and leave feedback!</p>'
      : ratingStats.reviews.map(rev => {
          const reviewer = storage.getUserById(rev.reviewerId);
          return `
            <div class="review-card">
              <div class="review-top">
                <div style="display:flex;align-items:center;gap:8px;">
                  ${renderAvatar(reviewer, 'avatar-xs')}
                  <div>
                    <strong style="font-size:0.88rem;">${escapeHtml(reviewer ? reviewer.fullName : 'Student')}</strong>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Learned: ${escapeHtml(rev.skill || 'Skill Swap')}</div>
                  </div>
                </div>
                ${renderStarsHtml(rev.rating)}
              </div>
              <p style="font-size:0.86rem;color:var(--text-secondary);">${escapeHtml(rev.comment)}</p>
            </div>
          `;
        }).join('');

    const body = document.getElementById('student-profile-modal-body');
    body.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-bottom:18px;">
        ${renderAvatar(student, 'avatar-lg')}
        <div style="flex:1;min-width:200px;">
          <h3 style="font-size:1.3rem;font-weight:800;">${escapeHtml(student.fullName)}</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:6px;">${escapeHtml(student.college)}</p>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${ratingStats.count > 0
              ? `<span class="rating-chip">&#9733; ${ratingStats.average} (${ratingStats.count} review${ratingStats.count > 1 ? 's' : ''})</span>`
              : '<span class="badge badge-explore">New Mentor</span>'}
            ${match && match.score > 0 ? `<span class="badge badge-${match.tier}">${match.score}% ${escapeHtml(match.badgeLabel)}</span>` : ''}
          </div>
        </div>
      </div>

      ${match && match.reason ? `
        <div class="match-box" style="margin-bottom:16px;">
          <div class="match-box-top">
            <span class="match-percent">Compatibility: ${match.score}%</span>
            <span class="badge badge-${match.tier}">${escapeHtml(match.badgeLabel)}</span>
          </div>
          <p class="match-reason">${escapeHtml(match.reason)}</p>
        </div>
      ` : ''}

      <p style="font-size:0.93rem;color:var(--text-secondary);margin-bottom:18px;">
        ${escapeHtml(student.bio || 'Student open to collaborative peer learning.')}
      </p>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:20px;">
        <div>
          <div class="skill-group-label">Can Teach</div>
          <div class="skill-tags">
            ${(student.teachSkills || []).map(s => `<span class="skill-tag skill-tag-teach">${escapeHtml(s)}</span>`).join('')}
          </div>
        </div>
        <div>
          <div class="skill-group-label">Wants to Learn</div>
          <div class="skill-tags">
            ${(student.learnSkills || []).map(s => `<span class="skill-tag skill-tag-learn">${escapeHtml(s)}</span>`).join('')}
          </div>
        </div>
      </div>

      <div style="margin-bottom:20px;">
        <div class="skill-group-label" style="margin-bottom:10px;">Student Reviews (${ratingStats.count})</div>
        <div class="reviews-list">${reviewsHtml}</div>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" class="btn btn-secondary" data-close-modal="student-profile-modal-backdrop">Close</button>
        ${(!currentUser || currentUser.id !== student.id)
          ? `<button type="button" class="btn btn-primary" id="modal-profile-connect-btn">Connect &amp; Request Skill</button>`
          : '<a href="profile.html" class="btn btn-primary">Edit My Profile</a>'}
      </div>
    `;

    // Rebind close button inside body
    body.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('student-profile-modal-backdrop').classList.remove('is-open');
      });
    });

    const connectBtn = document.getElementById('modal-profile-connect-btn');
    if (connectBtn) {
      connectBtn.addEventListener('click', () => {
        document.getElementById('student-profile-modal-backdrop').classList.remove('is-open');
        openConnectModal(student.id);
      });
    }

    document.getElementById('student-profile-modal-backdrop').classList.add('is-open');
  }

  /**
   * Open Connect / Learning Request Modal
   */
  function openConnectModal(targetUserId, onSuccessCallback) {
    const storage = window.SkillSwapStorage;
    const currentUser = storage.getCurrentUser();
    if (!currentUser) {
      showToast('Please log in or register to send a learning request.', 'warning');
      setTimeout(() => {
        window.location.href = `login.html?redirect=${encodeURIComponent(window.location.pathname.split('/').pop() || 'explore.html')}`;
      }, 600);
      return;
    }

    if (currentUser.role === 'admin') {
      showToast('Admin demo account cannot send student learning requests. Switch to a student account.', 'warning');
      return;
    }

    if (currentUser.id === targetUserId) {
      showToast('You cannot send a learning request to yourself.', 'warning');
      return;
    }

    const targetUser = storage.getUserById(targetUserId);
    if (!targetUser) return;

    ensureSharedModals();
    const match = window.SkillSwapMatching.computeMatch(currentUser, targetUser);
    const body = document.getElementById('connect-modal-body');

    const teachOptions = (targetUser.teachSkills || []).map(skill => {
      const isDesired = match.theyTeachYouWant.some(s => s.toLowerCase() === skill.toLowerCase());
      return `<option value="${escapeHtml(skill)}" ${isDesired ? 'selected' : ''}>${escapeHtml(skill)}${isDesired ? ' (Matches your goal)' : ''}</option>`;
    }).join('');

    const offerOptions = (currentUser.teachSkills || []).map(skill => {
      const theyWant = match.youTeachTheyWant.some(s => s.toLowerCase() === skill.toLowerCase());
      return `<option value="${escapeHtml(skill)}" ${theyWant ? 'selected' : ''}>${escapeHtml(skill)}${theyWant ? ' (They want to learn!)' : ''}</option>`;
    }).join('');

    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;background:var(--bg-surface-subtle);border:1px solid var(--border-lavender);margin-bottom:16px;">
        ${renderAvatar(targetUser, 'avatar-md')}
        <div>
          <strong style="font-size:1rem;">${escapeHtml(targetUser.fullName)}</strong>
          <div style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(targetUser.college)}</div>
          ${match.score > 0 ? `<div style="font-size:0.78rem;color:var(--violet-600);font-weight:700;margin-top:2px;">${match.score}% Match &bull; ${escapeHtml(match.badgeLabel)}</div>` : ''}
        </div>
      </div>

      <form id="connect-request-form" novalidate>
        <div id="connect-form-alert"></div>
        <div class="form-group">
          <label class="form-label" for="connect-skill-select">Skill you want to learn *</label>
          <select id="connect-skill-select" class="form-control" required>
            ${teachOptions || '<option value="">No teaching skills listed</option>'}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="connect-offer-select">Skill you can offer in return (optional)</label>
          <select id="connect-offer-select" class="form-control">
            <option value="">Open to helping with any of my skills</option>
            ${offerOptions}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="connect-message-input">Introduction message (optional)</label>
          <textarea id="connect-message-input" class="form-control" placeholder="Hi ${escapeHtml(targetUser.fullName.split(' ')[0])}! I'd love to learn together this week..."></textarea>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:8px;">
          <button type="button" class="btn btn-secondary" id="connect-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" ${!(targetUser.teachSkills && targetUser.teachSkills.length) ? 'disabled' : ''}>Send Request</button>
        </div>
      </form>
    `;

    document.getElementById('connect-cancel-btn').addEventListener('click', () => {
      document.getElementById('connect-modal-backdrop').classList.remove('is-open');
    });

    document.getElementById('connect-request-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const skillRequested = document.getElementById('connect-skill-select').value.trim();
      const skillOffered = document.getElementById('connect-offer-select').value.trim();
      const message = document.getElementById('connect-message-input').value.trim();
      const alertBox = document.getElementById('connect-form-alert');

      if (!skillRequested) {
        alertBox.innerHTML = '<div class="alert alert-danger">Please select a skill you want to learn.</div>';
        return;
      }

      const requests = storage.getRequests();
      // Prevent duplicate pending requests from same sender to same recipient for same skill
      const duplicate = requests.find(r =>
        r.fromUserId === currentUser.id &&
        r.toUserId === targetUser.id &&
        r.skillRequested.toLowerCase() === skillRequested.toLowerCase() &&
        r.status === 'Pending'
      );

      if (duplicate) {
        alertBox.innerHTML = `<div class="alert alert-warning">You already have a pending request to learn <strong>${escapeHtml(skillRequested)}</strong> from ${escapeHtml(targetUser.fullName)}.</div>`;
        return;
      }

      const newReq = {
        id: storage.generateId('req'),
        fromUserId: currentUser.id,
        toUserId: targetUser.id,
        skillRequested,
        skillOffered: skillOffered || (currentUser.teachSkills && currentUser.teachSkills[0]) || 'Peer Collaboration',
        message: message || `Hi ${targetUser.fullName.split(' ')[0]}, I'd love to learn ${skillRequested} from you!`,
        status: 'Pending',
        completed: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      requests.unshift(newReq);
      storage.saveRequests(requests);

      // Log activity for both users
      storage.addActivity(currentUser.id, 'send', `Sent a learning request for ${skillRequested} to ${targetUser.fullName}`);
      storage.addActivity(targetUser.id, 'inbox', `Received a learning request for ${skillRequested} from ${currentUser.fullName}`);

      // Trigger Notification for receiver
      if (window.SkillSwapNotifications) {
        window.SkillSwapNotifications.createNotification({
          userId: targetUser.id,
          type: 'request_received',
          title: 'New Learning Request',
          message: `${currentUser.fullName} wants to learn ${skillRequested} from you.`,
          link: 'requests.html'
        });
      }

      document.getElementById('connect-modal-backdrop').classList.remove('is-open');
      showToast(`Learning request sent to ${targetUser.fullName}!`, 'success');

      if (typeof onSuccessCallback === 'function') {
        onSuccessCallback(newReq);
      } else {
        document.dispatchEvent(new CustomEvent('skillswap:requestCreated', { detail: newReq }));
      }
    });

    document.getElementById('connect-modal-backdrop').classList.add('is-open');
  }

  /**
   * Build reusable Student Profile Card HTML
   */
  function buildStudentCardHtml(student, match, currentUser) {
    const ratingStats = window.SkillSwapStorage.getUserRatingStats(student.id);
    const theyTeachMatchSet = new Set((match && match.theyTeachYouWant ? match.theyTeachYouWant : []).map(s => s.toLowerCase()));
    const youTeachMatchSet = new Set((match && match.youTeachTheyWant ? match.youTeachTheyWant : []).map(s => s.toLowerCase()));

    const showMatchBox = currentUser && currentUser.id !== student.id && match && match.score > 0;
    const requests = window.SkillSwapStorage.getRequests();
    const hasPending = currentUser && requests.some(r =>
      r.fromUserId === currentUser.id && r.toUserId === student.id && r.status === 'Pending'
    );

    return `
      <article class="card card-interactive student-card" data-student-id="${escapeHtml(student.id)}">
        <div class="student-card-top">
          <div class="student-identity">
            ${renderAvatar(student, 'avatar-md')}
            <div class="student-identity-text">
              <h3 class="student-name">${escapeHtml(student.fullName)}</h3>
              <p class="student-college">${escapeHtml(student.college)}</p>
            </div>
          </div>
          ${ratingStats.count > 0
            ? `<span class="rating-chip" title="${ratingStats.count} reviews">&#9733; ${ratingStats.average}</span>`
            : `<span class="badge badge-explore">Peer</span>`}
        </div>

        ${showMatchBox ? `
          <div class="match-box">
            <div class="match-box-top">
              <span class="match-percent">${match.score}% Match</span>
              <span class="badge badge-${match.tier}">${escapeHtml(match.badgeLabel)}</span>
            </div>
            <p class="match-reason">${escapeHtml(match.reason)}</p>
          </div>
        ` : ''}

        <p class="student-bio">${escapeHtml(student.bio || 'College peer excited to exchange skills and collaborate.')}</p>

        <div>
          <div class="skill-group-label">Can Teach</div>
          <div class="skill-tags">
            ${(student.teachSkills || []).slice(0, 4).map(skill => {
              const highlight = theyTeachMatchSet.has(skill.toLowerCase()) ? 'skill-tag-match' : '';
              return `<span class="skill-tag skill-tag-teach ${highlight}">${escapeHtml(skill)}</span>`;
            }).join('')}
          </div>
        </div>

        <div>
          <div class="skill-group-label">Wants to Learn</div>
          <div class="skill-tags">
            ${(student.learnSkills || []).slice(0, 4).map(skill => {
              const highlight = youTeachMatchSet.has(skill.toLowerCase()) ? 'skill-tag-match' : '';
              return `<span class="skill-tag skill-tag-learn ${highlight}">${escapeHtml(skill)}</span>`;
            }).join('')}
          </div>
        </div>

        <div class="student-card-footer">
          <button type="button" class="btn btn-secondary btn-sm js-view-profile" data-student-id="${escapeHtml(student.id)}">
            View Profile
          </button>
          <button type="button" class="btn btn-primary btn-sm js-connect-student" data-student-id="${escapeHtml(student.id)}">
            ${hasPending ? 'Request Again' : 'Connect'}
          </button>
        </div>
      </article>
    `;
  }

  function bindStudentCardActions(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll('.js-view-profile').forEach(btn => {
      btn.addEventListener('click', () => {
        openStudentProfileModal(btn.getAttribute('data-student-id'));
      });
    });
    containerEl.querySelectorAll('.js-connect-student').forEach(btn => {
      btn.addEventListener('click', () => {
        openConnectModal(btn.getAttribute('data-student-id'));
      });
    });
  }

  /**
   * Initialize app shell on page load. Returns a promise that resolves when seed data is ready.
   */
  async function initShell() {
    applyTheme(window.SkillSwapStorage.getTheme());
    await window.SkillSwapStorage.ensureSeeded(false);
    renderNavbar();
    renderFooter();
    ensureSharedModals();
    return window.SkillSwapStorage.getCurrentUser();
  }

  window.SkillSwapApp = {
    escapeHtml,
    getInitials,
    renderAvatar,
    renderStarsHtml,
    showToast,
    applyTheme,
    renderNavbar,
    renderFooter,
    openStudentProfileModal,
    openConnectModal,
    buildStudentCardHtml,
    bindStudentCardActions,
    initShell
  };
})(window);
