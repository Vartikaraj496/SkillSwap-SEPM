/**
 * SkillSwap - Student Dashboard Module
 * Displays personalized welcome, profile completion meter, teaching/learning skills,
 * smart skill matches, pending & accepted requests, and recent activity feed.
 */
(function (window) {
  'use strict';

  function calculateProfileCompletion(user) {
    if (!user) return { percent: 0, missing: [] };
    const checks = [
      { ok: Boolean(user.fullName && user.fullName.trim().length >= 2), label: 'Full name' },
      { ok: Boolean(user.college && user.college.trim().length >= 2), label: 'College name' },
      { ok: Boolean(user.bio && user.bio.trim().length >= 15), label: 'Short bio' },
      { ok: Boolean(user.teachSkills && user.teachSkills.length > 0), label: 'Teaching skills' },
      { ok: Boolean(user.learnSkills && user.learnSkills.length > 0), label: 'Learning interests' },
      { ok: Boolean(user.avatar), label: 'Profile photo' }
    ];
    const completed = checks.filter(c => c.ok).length;
    const missing = checks.filter(c => !c.ok).map(c => c.label);
    const percent = Math.round((completed / checks.length) * 100);
    return { percent, missing };
  }

  function renderDashboardContent(user) {
    const root = document.getElementById('dashboard-root');
    if (!root) return;

    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;

    const completion = calculateProfileCompletion(user);
    const matches = window.SkillSwapMatching.getRankedMatches(user, { limit: 4 });
    const mutualOrDirectCount = window.SkillSwapMatching.getRankedMatches(user, { onlyRelevant: true }).length;

    const allRequests = storage.getRequests();
    const pendingIncoming = allRequests.filter(r => r.toUserId === user.id && r.status === 'Pending');
    const pendingOutgoing = allRequests.filter(r => r.fromUserId === user.id && r.status === 'Pending');
    const pendingAll = [...pendingIncoming, ...pendingOutgoing].sort((a, b) => b.createdAt - a.createdAt);

    const acceptedRequests = allRequests
      .filter(r => (r.fromUserId === user.id || r.toUserId === user.id) && r.status === 'Accepted')
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const ratingStats = storage.getUserRatingStats(user.id);
    const activities = storage.getActivities()
      .filter(a => a.userId === user.id)
      .slice(0, 6);

    const completionTip = completion.missing.length === 0
      ? 'Awesome! Your profile is 100% complete.'
      : `Add ${completion.missing[0].toLowerCase()} to boost your match visibility.`;

    const pendingHtml = pendingAll.length === 0
      ? `<p style="color:var(--text-muted);font-size:0.9rem;">No pending requests right now. <a href="explore.html" style="color:var(--violet-600);font-weight:700;">Explore peers &rarr;</a></p>`
      : pendingAll.slice(0, 4).map(req => {
          const isIncoming = req.toUserId === user.id;
          const peer = storage.getUserById(isIncoming ? req.fromUserId : req.toUserId);
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:12px;background:var(--bg-surface-muted);border:1px solid var(--border-subtle);">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${app.renderAvatar(peer, 'avatar-sm')}
                <div style="min-width:0;">
                  <div style="font-size:0.9rem;font-weight:700;">${escape(peer ? peer.fullName : 'Student')}</div>
                  <div style="font-size:0.78rem;color:var(--text-secondary);">
                    ${isIncoming ? `Wants to learn <strong>${escape(req.skillRequested)}</strong>` : `Requested <strong>${escape(req.skillRequested)}</strong>`}
                  </div>
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                ${isIncoming ? `
                  <button type="button" class="btn btn-success btn-sm js-dash-accept" data-req-id="${escape(req.id)}">Accept</button>
                  <button type="button" class="btn btn-outline-danger btn-sm js-dash-reject" data-req-id="${escape(req.id)}">Reject</button>
                ` : `
                  <span class="status-pill status-Pending">Pending</span>
                  <button type="button" class="btn btn-secondary btn-sm js-dash-cancel" data-req-id="${escape(req.id)}">Cancel</button>
                `}
              </div>
            </div>
          `;
        }).join('');

    const acceptedHtml = acceptedRequests.length === 0
      ? `<p style="color:var(--text-muted);font-size:0.9rem;">No accepted exchanges yet. Accept an incoming request or connect with a match!</p>`
      : acceptedRequests.slice(0, 4).map(req => {
          const isSender = req.fromUserId === user.id;
          const peer = storage.getUserById(isSender ? req.toUserId : req.fromUserId);
          const alreadyReviewed = storage.getReviews().some(rv => rv.exchangeId === req.id && rv.reviewerId === user.id);
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:12px;background:var(--bg-surface-subtle);border:1px solid var(--border-lavender);">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${app.renderAvatar(peer, 'avatar-sm')}
                <div style="min-width:0;">
                  <div style="font-size:0.9rem;font-weight:700;">${escape(peer ? peer.fullName : 'Student')}</div>
                  <div style="font-size:0.78rem;color:var(--text-secondary);">
                    ${escape(req.skillRequested)} &harr; ${escape(req.skillOffered || 'Collaboration')}
                  </div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                ${req.completed
                  ? (alreadyReviewed
                    ? '<span class="status-pill status-Completed">Completed &amp; Reviewed</span>'
                    : `<a href="requests.html?tab=accepted" class="btn btn-primary btn-sm">Leave Review</a>`)
                  : `<button type="button" class="btn btn-soft btn-sm js-dash-complete" data-req-id="${escape(req.id)}">Mark Completed</button>`}
              </div>
            </div>
          `;
        }).join('');

    const matchesHtml = matches.length === 0
      ? '<p style="color:var(--text-muted);">No peers found yet.</p>'
      : matches.map(({ student, match }) => `
          <div class="card card-interactive" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${app.renderAvatar(student, 'avatar-sm')}
                <div style="min-width:0;">
                  <div class="student-name" style="font-size:0.95rem;">${escape(student.fullName)}</div>
                  <div style="font-size:0.76rem;color:var(--text-muted);">${escape(student.college)}</div>
                </div>
              </div>
              <span class="badge badge-${match.tier}">${match.score}%</span>
            </div>
            <p class="match-reason">${escape(match.reason)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:6px;">
              <button type="button" class="btn btn-secondary btn-sm js-view-profile" data-student-id="${escape(student.id)}">Profile</button>
              <button type="button" class="btn btn-primary btn-sm js-connect-student" data-student-id="${escape(student.id)}">Connect</button>
            </div>
          </div>
        `).join('');

    const activityHtml = activities.length === 0
      ? '<p style="color:var(--text-muted);font-size:0.88rem;">Your recent skill swaps and updates will appear here.</p>'
      : `<div class="activity-list">
          ${activities.map(act => `
            <div class="activity-item">
              <div class="activity-dot">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </div>
              <div>
                <div class="activity-text">${escape(act.text)}</div>
                <div class="activity-time">${window.SkillSwapNotifications.formatRelativeTime(act.createdAt)}</div>
              </div>
            </div>
          `).join('')}
        </div>`;

    root.innerHTML = `
      <section class="dashboard-hero">
        <div class="dashboard-welcome">
          ${app.renderAvatar(user, 'avatar-lg')}
          <div>
            <h1>Welcome back, ${escape(user.fullName)}!</h1>
            <p>${escape(user.college)} &bull; Ready to learn something new today?</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
              <a href="explore.html" class="btn btn-primary btn-sm">Find Skill Partners</a>
              <a href="profile.html" class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.28);">Edit Profile</a>
            </div>
          </div>
        </div>

        <div class="completion-card">
          <div class="completion-top">
            <span>Profile Completion</span>
            <span>${completion.percent}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${completion.percent}%;"></div>
          </div>
          <div class="completion-tip">${escape(completionTip)}</div>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
          <div>
            <div class="kpi-value">${mutualOrDirectCount}</div>
            <div class="kpi-label">Skill Matches</div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <div>
            <div class="kpi-value">${pendingAll.length}</div>
            <div class="kpi-label">Pending Requests</div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <div>
            <div class="kpi-value">${acceptedRequests.length}</div>
            <div class="kpi-label">Accepted Swaps</div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          </div>
          <div>
            <div class="kpi-value">${ratingStats.count > 0 ? `${ratingStats.average} &#9733;` : 'New'}</div>
            <div class="kpi-label">${ratingStats.count} Review${ratingStats.count === 1 ? '' : 's'}</div>
          </div>
        </div>
      </section>

      <div class="dashboard-grid">
        <div class="stack-col">
          <!-- Suggested Skill Matches -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Suggested Skill Matches
              </h2>
              <a href="explore.html" class="btn btn-soft btn-sm">See All</a>
            </div>
            <div id="dash-matches-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;">
              ${matchesHtml}
            </div>
          </section>

          <!-- Pending Learning Requests -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                Pending Learning Requests
              </h2>
              <a href="requests.html" class="btn btn-secondary btn-sm">Manage All</a>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${pendingHtml}
            </div>
          </section>

          <!-- Accepted Requests -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
                Accepted Exchanges
              </h2>
              <a href="requests.html?tab=accepted" class="btn btn-secondary btn-sm">Open Exchanges</a>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${acceptedHtml}
            </div>
          </section>
        </div>

        <div class="stack-col">
          <!-- Skills I Can Teach & Learn -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">My Skill Exchange Profile</h2>
              <a href="profile.html" class="btn btn-soft btn-sm">Update</a>
            </div>

            <div style="margin-bottom:18px;">
              <div class="skill-group-label">Skills I Can Teach (${(user.teachSkills || []).length})</div>
              <div class="skill-tags">
                ${(user.teachSkills || []).length > 0
                  ? user.teachSkills.map(s => `<span class="skill-tag skill-tag-teach">${escape(s)}</span>`).join('')
                  : '<span style="font-size:0.85rem;color:var(--text-muted);">No teaching skills listed yet.</span>'}
              </div>
            </div>

            <div>
              <div class="skill-group-label">Skills I Want to Learn (${(user.learnSkills || []).length})</div>
              <div class="skill-tags">
                ${(user.learnSkills || []).length > 0
                  ? user.learnSkills.map(s => `<span class="skill-tag skill-tag-learn">${escape(s)}</span>`).join('')
                  : '<span style="font-size:0.85rem;color:var(--text-muted);">No learning goals listed yet.</span>'}
              </div>
            </div>
          </section>

          <!-- Recent Activity -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">Recent Activity</h2>
            </div>
            ${activityHtml}
          </section>
        </div>
      </div>
    `;

    // Bind card actions & quick request actions
    app.bindStudentCardActions(document.getElementById('dash-matches-grid'));

    root.querySelectorAll('.js-dash-accept').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SkillSwapRequests.respondToRequest(btn.getAttribute('data-req-id'), 'Accepted');
        renderDashboardContent(storage.getCurrentUser());
      });
    });

    root.querySelectorAll('.js-dash-reject').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SkillSwapRequests.respondToRequest(btn.getAttribute('data-req-id'), 'Rejected');
        renderDashboardContent(storage.getCurrentUser());
      });
    });

    root.querySelectorAll('.js-dash-cancel').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SkillSwapRequests.cancelRequest(btn.getAttribute('data-req-id'));
        renderDashboardContent(storage.getCurrentUser());
      });
    });

    root.querySelectorAll('.js-dash-complete').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SkillSwapRequests.markExchangeCompleted(btn.getAttribute('data-req-id'));
        renderDashboardContent(storage.getCurrentUser());
      });
    });
  }

  async function initDashboard() {
    const user = await window.SkillSwapApp.initShell();
    if (!user) {
      window.location.href = 'login.html?redirect=dashboard.html';
      return;
    }
    if (user.role === 'admin') {
      window.location.href = 'admin.html';
      return;
    }

    renderDashboardContent(user);

    document.addEventListener('skillswap:requestCreated', () => {
      const fresh = window.SkillSwapStorage.getCurrentUser();
      if (fresh) renderDashboardContent(fresh);
    });
  }

  window.SkillSwapDashboard = {
    initDashboard,
    calculateProfileCompletion
  };
})(window);
