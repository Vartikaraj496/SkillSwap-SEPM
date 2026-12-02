/**
 * SkillSwap - Learning Requests & Exchange Reviews Controller
 * Handles incoming requests (Accept / Reject), sent requests (Cancel),
 * marking accepted exchanges as Completed, and submitting 1-5 star reviews.
 */
(function (window) {
  'use strict';

  function respondToRequest(requestId, nextStatus) {
    const storage = window.SkillSwapStorage;
    const currentUser = storage.getCurrentUser();
    if (!currentUser) return;

    const requests = storage.getRequests();
    const idx = requests.findIndex(r => r.id === requestId);
    if (idx === -1) return;

    const req = requests[idx];
    if (req.toUserId !== currentUser.id || req.status !== 'Pending') return;

    req.status = nextStatus; // 'Accepted' | 'Rejected'
    req.updatedAt = Date.now();
    requests[idx] = req;
    storage.saveRequests(requests);

    const sender = storage.getUserById(req.fromUserId);
    if (nextStatus === 'Accepted') {
      storage.addActivity(currentUser.id, 'check', `Accepted ${sender ? sender.fullName : 'a peer'}'s request to learn ${req.skillRequested}`);
      storage.addActivity(req.fromUserId, 'check', `${currentUser.fullName} accepted your request to learn ${req.skillRequested}`);
      if (window.SkillSwapNotifications) {
        window.SkillSwapNotifications.createNotification({
          userId: req.fromUserId,
          type: 'request_accepted',
          title: 'Learning Request Accepted!',
          message: `${currentUser.fullName} accepted your request to learn ${req.skillRequested}.`,
          link: 'requests.html?tab=accepted'
        });
      }
      window.SkillSwapApp.showToast('Learning request accepted!', 'success');
    } else {
      storage.addActivity(currentUser.id, 'x', `Declined ${sender ? sender.fullName : 'a peer'}'s request for ${req.skillRequested}`);
      if (window.SkillSwapNotifications) {
        window.SkillSwapNotifications.createNotification({
          userId: req.fromUserId,
          type: 'request_rejected',
          title: 'Learning Request Declined',
          message: `${currentUser.fullName} declined your request for ${req.skillRequested}.`,
          link: 'explore.html'
        });
      }
      window.SkillSwapApp.showToast('Learning request rejected.', 'info');
    }
  }

  function cancelRequest(requestId) {
    const storage = window.SkillSwapStorage;
    const currentUser = storage.getCurrentUser();
    if (!currentUser) return;

    const requests = storage.getRequests();
    const idx = requests.findIndex(r => r.id === requestId);
    if (idx === -1) return;

    const req = requests[idx];
    if (req.fromUserId !== currentUser.id || req.status !== 'Pending') return;

    req.status = 'Cancelled';
    req.updatedAt = Date.now();
    requests[idx] = req;
    storage.saveRequests(requests);

    const receiver = storage.getUserById(req.toUserId);
    storage.addActivity(currentUser.id, 'x', `Cancelled request for ${req.skillRequested} to ${receiver ? receiver.fullName : 'peer'}`);
    window.SkillSwapApp.showToast('Pending request cancelled.', 'info');
  }

  function markExchangeCompleted(requestId) {
    const storage = window.SkillSwapStorage;
    const currentUser = storage.getCurrentUser();
    if (!currentUser) return;

    const requests = storage.getRequests();
    const idx = requests.findIndex(r => r.id === requestId);
    if (idx === -1) return;

    const req = requests[idx];
    if (req.status !== 'Accepted' || (req.fromUserId !== currentUser.id && req.toUserId !== currentUser.id)) return;

    req.completed = true;
    req.updatedAt = Date.now();
    requests[idx] = req;
    storage.saveRequests(requests);

    const otherId = req.fromUserId === currentUser.id ? req.toUserId : req.fromUserId;
    const otherUser = storage.getUserById(otherId);
    storage.addActivity(currentUser.id, 'check', `Marked ${req.skillRequested} exchange with ${otherUser ? otherUser.fullName : 'peer'} as completed`);
    storage.addActivity(otherId, 'check', `${currentUser.fullName} marked your ${req.skillRequested} exchange as completed`);

    if (window.SkillSwapNotifications) {
      window.SkillSwapNotifications.createNotification({
        userId: otherId,
        type: 'request_accepted',
        title: 'Exchange Completed — Leave a Review',
        message: `${currentUser.fullName} marked your ${req.skillRequested} exchange as completed. Rate your experience!`,
        link: 'requests.html?tab=accepted'
      });
    }

    window.SkillSwapApp.showToast('Exchange marked as completed! You can now leave a review.', 'success');
  }

  function openReviewModal(requestId, onDone) {
    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;
    const currentUser = storage.getCurrentUser();
    if (!currentUser) return;

    const req = storage.getRequests().find(r => r.id === requestId);
    if (!req || !req.completed) return;

    const existing = storage.getReviews().find(rv => rv.exchangeId === req.id && rv.reviewerId === currentUser.id);
    if (existing) {
      app.showToast('You have already reviewed this exchange.', 'warning');
      return;
    }

    const revieweeId = req.fromUserId === currentUser.id ? req.toUserId : req.fromUserId;
    const reviewee = storage.getUserById(revieweeId);
    const skillContext = req.fromUserId === currentUser.id ? req.skillRequested : (req.skillOffered || req.skillRequested);

    let backdrop = document.getElementById('review-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'review-modal-backdrop';
      backdrop.className = 'modal-backdrop';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('is-open');
      });
    }

    let selectedRating = 5;

    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
        <div class="modal-header">
          <h2 id="review-modal-title">Rate &amp; Review Exchange</h2>
          <button type="button" class="modal-close" id="review-modal-close">&times;</button>
        </div>

        <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;padding:12px;border-radius:12px;background:var(--bg-surface-subtle);">
          ${app.renderAvatar(reviewee, 'avatar-sm')}
          <div>
            <strong>${escape(reviewee ? reviewee.fullName : 'Student')}</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Skill topic: ${escape(skillContext)}</div>
          </div>
        </div>

        <form id="review-submit-form" novalidate>
          <div id="review-form-alert"></div>
          <div class="form-group">
            <label class="form-label">Your Rating (1 to 5 Stars) *</label>
            <div class="star-picker" id="review-star-picker">
              ${[1, 2, 3, 4, 5].map(num => `<button type="button" class="star-btn is-active" data-star="${num}" aria-label="${num} stars">&#9733;</button>`).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="review-comment-input">Short Review *</label>
            <textarea id="review-comment-input" class="form-control" placeholder="Share how the session went and what you learned together..." required></textarea>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-secondary" id="review-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">Submit Review</button>
          </div>
        </form>
      </div>
    `;

    const closeModal = () => backdrop.classList.remove('is-open');
    document.getElementById('review-modal-close').addEventListener('click', closeModal);
    document.getElementById('review-cancel-btn').addEventListener('click', closeModal);

    const starBtns = backdrop.querySelectorAll('.star-btn');
    function updateStars(val) {
      selectedRating = val;
      starBtns.forEach(btn => {
        const s = Number(btn.getAttribute('data-star'));
        btn.classList.toggle('is-active', s <= val);
      });
    }
    starBtns.forEach(btn => {
      btn.addEventListener('click', () => updateStars(Number(btn.getAttribute('data-star'))));
    });

    document.getElementById('review-submit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const comment = document.getElementById('review-comment-input').value.trim();
      const alertEl = document.getElementById('review-form-alert');

      if (comment.length < 5) {
        alertEl.innerHTML = '<div class="alert alert-danger">Please write a short review (at least 5 characters).</div>';
        return;
      }

      // Double check duplicate prevention
      const reviews = storage.getReviews();
      if (reviews.some(rv => rv.exchangeId === req.id && rv.reviewerId === currentUser.id)) {
        alertEl.innerHTML = '<div class="alert alert-warning">You have already reviewed this completed exchange.</div>';
        return;
      }

      reviews.unshift({
        id: storage.generateId('rev'),
        exchangeId: req.id,
        reviewerId: currentUser.id,
        revieweeId,
        skill: skillContext,
        rating: selectedRating,
        comment,
        createdAt: Date.now()
      });
      storage.saveReviews(reviews);

      storage.addActivity(currentUser.id, 'star', `Rated ${reviewee ? reviewee.fullName : 'peer'} ${selectedRating}/5 stars for ${skillContext}`);
      storage.addActivity(revieweeId, 'star', `Received a ${selectedRating}-star review from ${currentUser.fullName}`);

      closeModal();
      app.showToast('Thank you! Your review has been published.', 'success');
      if (typeof onDone === 'function') onDone();
    });

    backdrop.classList.add('is-open');
  }

  async function initRequestsPage() {
    const currentUser = await window.SkillSwapApp.initShell();
    if (!currentUser) {
      window.location.href = 'login.html?redirect=requests.html';
      return;
    }
    if (currentUser.role === 'admin') {
      window.location.href = 'admin.html';
      return;
    }

    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;

    const params = new URLSearchParams(window.location.search);
    let activeTab = params.get('tab') || 'incoming';
    if (!['incoming', 'sent', 'accepted'].includes(activeTab)) activeTab = 'incoming';

    const tabsEl = document.getElementById('requests-tabs');
    const listEl = document.getElementById('requests-list');

    function render() {
      const all = storage.getRequests().sort((a, b) => b.createdAt - a.createdAt);
      const incoming = all.filter(r => r.toUserId === currentUser.id);
      const sent = all.filter(r => r.fromUserId === currentUser.id);
      const accepted = all.filter(r => (r.fromUserId === currentUser.id || r.toUserId === currentUser.id) && r.status === 'Accepted');
      const reviews = storage.getReviews();

      tabsEl.innerHTML = `
        <button type="button" class="tab-btn ${activeTab === 'incoming' ? 'active' : ''}" data-tab="incoming">
          Incoming Requests <span class="tab-count">${incoming.filter(r => r.status === 'Pending').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'sent' ? 'active' : ''}" data-tab="sent">
          Sent Requests <span class="tab-count">${sent.length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'accepted' ? 'active' : ''}" data-tab="accepted">
          Accepted &amp; Completed <span class="tab-count">${accepted.length}</span>
        </button>
      `;

      tabsEl.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-tab');
          render();
        });
      });

      const list = activeTab === 'incoming' ? incoming : (activeTab === 'sent' ? sent : accepted);

      if (list.length === 0) {
        const emptyMsgs = {
          incoming: 'No incoming learning requests yet. Complete your profile so peers can find and connect with you!',
          sent: 'You have not sent any learning requests yet. Explore peers and click Connect to start swapping skills.',
          accepted: 'No accepted exchanges yet. Once a request is accepted, you can mark it completed and leave a review here.'
        };
        listEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </div>
            <h3>Nothing here yet</h3>
            <p>${emptyMsgs[activeTab]}</p>
            <a href="explore.html" class="btn btn-primary btn-sm">Explore Students</a>
          </div>
        `;
        return;
      }

      listEl.innerHTML = list.map(req => {
        const isSender = req.fromUserId === currentUser.id;
        const peerId = isSender ? req.toUserId : req.fromUserId;
        const peer = storage.getUserById(peerId);
        const displayStatus = req.completed ? 'Completed' : req.status;
        const alreadyReviewed = reviews.some(rv => rv.exchangeId === req.id && rv.reviewerId === currentUser.id);
        const myReview = reviews.find(rv => rv.exchangeId === req.id && rv.reviewerId === currentUser.id);

        let actionsHtml = '';
        if (activeTab === 'incoming' && req.status === 'Pending') {
          actionsHtml = `
            <button type="button" class="btn btn-success btn-sm js-req-accept" data-req-id="${escape(req.id)}">Accept</button>
            <button type="button" class="btn btn-outline-danger btn-sm js-req-reject" data-req-id="${escape(req.id)}">Reject</button>
          `;
        } else if (activeTab === 'sent' && req.status === 'Pending') {
          actionsHtml = `
            <button type="button" class="btn btn-outline-danger btn-sm js-req-cancel" data-req-id="${escape(req.id)}">Cancel Request</button>
          `;
        } else if (req.status === 'Accepted' && !req.completed) {
          actionsHtml = `
            <button type="button" class="btn btn-primary btn-sm js-req-complete" data-req-id="${escape(req.id)}">Mark Completed</button>
          `;
        } else if (req.completed) {
          actionsHtml = alreadyReviewed
            ? `<span class="badge badge-direct">&#9733; You rated ${myReview.rating}/5</span>`
            : `<button type="button" class="btn btn-primary btn-sm js-req-review" data-req-id="${escape(req.id)}">Leave Review</button>`;
        }

        return `
          <article class="card request-card">
            <div class="request-main">
              <div class="request-user-row">
                ${app.renderAvatar(peer, 'avatar-sm')}
                <div>
                  <strong style="font-size:1rem;">${escape(peer ? peer.fullName : 'Student')}</strong>
                  <span style="font-size:0.8rem;color:var(--text-muted);margin-left:6px;">${escape(peer ? peer.college : '')}</span>
                  <div style="font-size:0.75rem;color:var(--text-muted);">
                    ${isSender ? 'Sent to mentor' : 'Incoming request'} &bull; ${window.SkillSwapNotifications.formatRelativeTime(req.createdAt)}
                  </div>
                </div>
                <span class="status-pill status-${escape(displayStatus)}" style="margin-left:auto;">${escape(displayStatus)}</span>
              </div>

              <div class="request-skills-line">
                <span class="skill-tag skill-tag-teach">Skill Requested: ${escape(req.skillRequested)}</span>
                ${req.skillOffered ? `<span class="skill-tag skill-tag-learn">Offered in Return: ${escape(req.skillOffered)}</span>` : ''}
              </div>

              ${req.message ? `<div class="request-message">&ldquo;${escape(req.message)}&rdquo;</div>` : ''}
            </div>

            <div class="request-actions">
              <button type="button" class="btn btn-secondary btn-sm js-view-peer" data-peer-id="${escape(peerId)}">View Profile</button>
              ${actionsHtml}
            </div>
          </article>
        `;
      }).join('');

      listEl.querySelectorAll('.js-view-peer').forEach(btn => {
        btn.addEventListener('click', () => app.openStudentProfileModal(btn.getAttribute('data-peer-id')));
      });
      listEl.querySelectorAll('.js-req-accept').forEach(btn => {
        btn.addEventListener('click', () => {
          respondToRequest(btn.getAttribute('data-req-id'), 'Accepted');
          render();
        });
      });
      listEl.querySelectorAll('.js-req-reject').forEach(btn => {
        btn.addEventListener('click', () => {
          respondToRequest(btn.getAttribute('data-req-id'), 'Rejected');
          render();
        });
      });
      listEl.querySelectorAll('.js-req-cancel').forEach(btn => {
        btn.addEventListener('click', () => {
          cancelRequest(btn.getAttribute('data-req-id'));
          render();
        });
      });
      listEl.querySelectorAll('.js-req-complete').forEach(btn => {
        btn.addEventListener('click', () => {
          markExchangeCompleted(btn.getAttribute('data-req-id'));
          render();
        });
      });
      listEl.querySelectorAll('.js-req-review').forEach(btn => {
        btn.addEventListener('click', () => {
          openReviewModal(btn.getAttribute('data-req-id'), render);
        });
      });
    }

    render();
  }

  window.SkillSwapRequests = {
    respondToRequest,
    cancelRequest,
    markExchangeCompleted,
    openReviewModal,
    initRequestsPage
  };
})(window);
