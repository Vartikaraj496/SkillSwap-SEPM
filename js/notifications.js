/**
 * SkillSwap - Interactive Notifications System
 * Manages creation, retrieval, unread badge counts, and interactive drawer/dropdown.
 */
(function (window) {
  'use strict';

  function getUserNotifications(userId) {
    if (!userId) return [];
    const { getNotifications } = window.SkillSwapStorage;
    return getNotifications()
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  function getUnreadCount(userId) {
    return getUserNotifications(userId).filter(n => !n.read).length;
  }

  function createNotification({ userId, type, title, message, link, meta }) {
    if (!userId) return null;
    const { getNotifications, saveNotifications, generateId } = window.SkillSwapStorage;
    const all = getNotifications();
    const item = {
      id: generateId('notif'),
      userId,
      type: type || 'info',
      title: title || 'SkillSwap Update',
      message: message || '',
      link: link || 'dashboard.html',
      meta: meta || {},
      read: false,
      createdAt: Date.now()
    };
    all.unshift(item);
    saveNotifications(all.slice(0, 300));
    refreshNotificationBadge();
    return item;
  }

  function markAsRead(notificationId) {
    const { getNotifications, saveNotifications } = window.SkillSwapStorage;
    const all = getNotifications();
    let changed = false;
    const updated = all.map(n => {
      if (n.id === notificationId && !n.read) {
        changed = true;
        return { ...n, read: true };
      }
      return n;
    });
    if (changed) {
      saveNotifications(updated);
      refreshNotificationBadge();
      renderNotificationPanel();
    }
  }

  function markAllAsRead(userId) {
    if (!userId) return;
    const { getNotifications, saveNotifications } = window.SkillSwapStorage;
    const all = getNotifications();
    const updated = all.map(n => (n.userId === userId ? { ...n, read: true } : n));
    saveNotifications(updated);
    refreshNotificationBadge();
    renderNotificationPanel();
  }

  function formatRelativeTime(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(ts).toLocaleDateString();
  }

  function getNotificationIcon(type) {
    switch (type) {
      case 'request_received':
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
      case 'request_accepted':
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>';
      case 'request_rejected':
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
      case 'new_match':
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      default:
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
    }
  }

  function refreshNotificationBadge() {
    const user = window.SkillSwapStorage.getCurrentUser();
    const badgeEl = document.getElementById('notif-badge');
    if (!badgeEl) return;
    if (!user) {
      badgeEl.style.display = 'none';
      return;
    }
    const count = getUnreadCount(user.id);
    if (count > 0) {
      badgeEl.textContent = count > 9 ? '9+' : String(count);
      badgeEl.style.display = 'inline-flex';
    } else {
      badgeEl.style.display = 'none';
    }
  }

  function renderNotificationPanel() {
    const listEl = document.getElementById('notif-panel-list');
    if (!listEl) return;
    const user = window.SkillSwapStorage.getCurrentUser();
    if (!user) {
      listEl.innerHTML = '<div class="notif-empty">Sign in to view your notifications.</div>';
      return;
    }

    const items = getUserNotifications(user.id);
    const markAllBtn = document.getElementById('notif-mark-all');
    if (markAllBtn) {
      markAllBtn.disabled = items.every(n => n.read);
    }

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="notif-empty">
          <p>No notifications yet.</p>
          <span>Connect with peers or update your skills to see matches here!</span>
        </div>`;
      return;
    }

    const escapeHtml = window.SkillSwapApp ? window.SkillSwapApp.escapeHtml : (s => String(s));

    listEl.innerHTML = items.map(n => `
      <div class="notif-item ${n.read ? 'is-read' : 'is-unread'}" data-notif-id="${n.id}">
        <div class="notif-item-icon type-${escapeHtml(n.type)}">
          ${getNotificationIcon(n.type)}
        </div>
        <div class="notif-item-body">
          <div class="notif-item-top">
            <strong>${escapeHtml(n.title)}</strong>
            <span class="notif-time">${formatRelativeTime(n.createdAt)}</span>
          </div>
          <p>${escapeHtml(n.message)}</p>
          <div class="notif-item-actions">
            ${n.link ? `<a href="${escapeHtml(n.link)}" class="notif-link-btn" data-notif-visit="${n.id}">Open</a>` : ''}
            ${!n.read ? `<button type="button" class="notif-read-btn" data-notif-read="${n.id}">Mark as read</button>` : '<span class="notif-read-label">Read</span>'}
          </div>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-notif-read]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        markAsRead(btn.getAttribute('data-notif-read'));
      });
    });

    listEl.querySelectorAll('[data-notif-visit]').forEach(link => {
      link.addEventListener('click', () => {
        markAsRead(link.getAttribute('data-notif-visit'));
      });
    });
  }

  function initNotificationUI() {
    const toggleBtn = document.getElementById('notif-toggle-btn');
    const panel = document.getElementById('notif-panel');
    const markAllBtn = document.getElementById('notif-mark-all');
    const closeBtn = document.getElementById('notif-close-btn');

    refreshNotificationBadge();

    if (toggleBtn && panel) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = panel.classList.contains('is-open');
        if (!isOpen) {
          renderNotificationPanel();
          panel.classList.add('is-open');
          toggleBtn.setAttribute('aria-expanded', 'true');
        } else {
          panel.classList.remove('is-open');
          toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });

      document.addEventListener('click', (e) => {
        if (panel.classList.contains('is-open') && !panel.contains(e.target) && e.target !== toggleBtn && !toggleBtn.contains(e.target)) {
          panel.classList.remove('is-open');
          toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    if (closeBtn && panel) {
      closeBtn.addEventListener('click', () => {
        panel.classList.remove('is-open');
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
      });
    }

    if (markAllBtn) {
      markAllBtn.addEventListener('click', () => {
        const user = window.SkillSwapStorage.getCurrentUser();
        if (user) markAllAsRead(user.id);
      });
    }
  }

  window.SkillSwapNotifications = {
    getUserNotifications,
    getUnreadCount,
    createNotification,
    markAsRead,
    markAllAsRead,
    refreshNotificationBadge,
    renderNotificationPanel,
    initNotificationUI,
    formatRelativeTime
  };
})(window);
