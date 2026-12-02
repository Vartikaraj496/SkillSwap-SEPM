/**
 * SkillSwap - Admin Dashboard Controller (Local Prototype Simulation)
 * Displays platform metrics, student management, review moderation,
 * and a Reset Demo Data action.
 */
(function (window) {
  'use strict';

  async function initAdminPage() {
    const currentUser = await window.SkillSwapApp.initShell();
    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;

    const root = document.getElementById('admin-root');
    if (!root) return;

    // Require demo admin account — offer clear one-click demo admin switch for CCA presentation
    if (!currentUser || currentUser.role !== 'admin') {
      root.innerHTML = `
        <div class="alert alert-info">
          <div>
            <strong>Local Admin Simulation Notice:</strong> In this client-side HTML/CSS/JS prototype, admin permissions are simulated locally using a separated demo moderator account (<code>admin@skillswap.edu</code>).
          </div>
        </div>
        <div class="card" style="max-width:560px;margin:24px auto;text-align:center;padding:36px;">
          <div class="empty-state-icon" style="margin:0 auto 14px;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h1 style="font-size:1.5rem;font-weight:800;margin-bottom:8px;">Admin Console Access</h1>
          <p style="color:var(--text-secondary);margin-bottom:22px;">
            ${currentUser ? `You are currently signed in as student <strong>${escape(currentUser.fullName)}</strong>.` : 'You are not signed in.'} Switch to the Demo Admin account to inspect platform statistics, moderate reviews, or reset demo data.
          </p>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:12px;">
            <button type="button" id="admin-quick-login-btn" class="btn btn-primary">Enter as Demo Admin</button>
            <a href="login.html" class="btn btn-secondary">Go to Login Page</a>
          </div>
        </div>
      `;

      document.getElementById('admin-quick-login-btn').addEventListener('click', () => {
        const admin = storage.getUserByEmail('admin@skillswap.edu');
        if (!admin) {
          app.showToast('Demo admin account missing. Resetting demo data...', 'warning');
          storage.ensureSeeded(true).then(() => window.location.reload());
          return;
        }
        storage.setSession({ userId: admin.id, role: 'admin', loginAt: Date.now() });
        app.showToast('Signed in as Demo Admin.', 'success');
        setTimeout(() => window.location.reload(), 300);
      });
      return;
    }

    function renderAdminDashboard(searchTerm) {
      const students = storage.getStudents();
      const requests = storage.getRequests();
      const reviews = storage.getReviews();

      const uniqueSkills = new Set();
      let totalSkillEntries = 0;
      students.forEach(s => {
        (s.teachSkills || []).forEach(sk => {
          uniqueSkills.add(sk.toLowerCase());
          totalSkillEntries++;
        });
        (s.learnSkills || []).forEach(sk => {
          uniqueSkills.add(sk.toLowerCase());
          totalSkillEntries++;
        });
      });

      const acceptedExchanges = requests.filter(r => r.status === 'Accepted' || r.completed).length;

      const q = (searchTerm || '').trim().toLowerCase();
      const filteredStudents = q
        ? students.filter(s =>
            s.fullName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.college.toLowerCase().includes(q)
          )
        : students;

      root.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Admin Moderation Console</h1>
            <p class="page-subtitle">Monitor SkillSwap campus metrics, manage student profiles, and moderate reviews.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" id="admin-reset-demo-btn" class="btn btn-outline-danger">Reset Demo Data</button>
            <a href="explore.html" class="btn btn-secondary">View Public Directory</a>
          </div>
        </div>

        <div class="alert alert-info">
          <div>
            <strong>Simulated Local Permissions:</strong> All admin actions run locally in browser <code>LocalStorage</code> for frontend prototype demonstration. Removing a profile or review updates stored data immediately across all pages.
          </div>
        </div>

        <section class="kpi-grid">
          <div class="card kpi-card">
            <div class="kpi-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div>
              <div class="kpi-value">${students.length}</div>
              <div class="kpi-label">Registered Students</div>
            </div>
          </div>

          <div class="card kpi-card">
            <div class="kpi-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            </div>
            <div>
              <div class="kpi-value">${totalSkillEntries} <span style="font-size:0.85rem;font-weight:600;color:var(--text-muted);">(${uniqueSkills.size} unique)</span></div>
              <div class="kpi-label">Total Skills Listed</div>
            </div>
          </div>

          <div class="card kpi-card">
            <div class="kpi-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </div>
            <div>
              <div class="kpi-value">${requests.length}</div>
              <div class="kpi-label">Total Learning Requests</div>
            </div>
          </div>

          <div class="card kpi-card">
            <div class="kpi-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <div>
              <div class="kpi-value">${acceptedExchanges}</div>
              <div class="kpi-label">Accepted Exchanges</div>
            </div>
          </div>
        </section>

        <section class="card" style="margin-bottom:24px;">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">Student Management (${filteredStudents.length})</h2>
            <input type="search" id="admin-student-search" class="form-control" style="max-width:300px;" placeholder="Filter by name, email, or college..." value="${escape(searchTerm || '')}" />
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>College</th>
                  <th>Teaches</th>
                  <th>Wants to Learn</th>
                  <th>Rating</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredStudents.length === 0
                  ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">No students match your filter.</td></tr>'
                  : filteredStudents.map(stu => {
                      const stats = storage.getUserRatingStats(stu.id);
                      return `
                        <tr>
                          <td>
                            <div style="display:flex;align-items:center;gap:10px;">
                              ${app.renderAvatar(stu, 'avatar-xs')}
                              <div>
                                <div style="font-weight:700;">${escape(stu.fullName)}</div>
                                <div style="font-size:0.78rem;color:var(--text-muted);">${escape(stu.email)}</div>
                              </div>
                            </div>
                          </td>
                          <td>${escape(stu.college)}</td>
                          <td><span class="skill-tags">${(stu.teachSkills || []).slice(0, 2).map(s => `<span class="skill-tag skill-tag-teach">${escape(s)}</span>`).join('')}${(stu.teachSkills || []).length > 2 ? `<span style="font-size:0.76rem;color:var(--text-muted);">+${stu.teachSkills.length - 2}</span>` : ''}</span></td>
                          <td><span class="skill-tags">${(stu.learnSkills || []).slice(0, 2).map(s => `<span class="skill-tag skill-tag-learn">${escape(s)}</span>`).join('')}</span></td>
                          <td>${stats.count > 0 ? `${stats.average} &#9733; (${stats.count})` : 'No reviews'}</td>
                          <td style="text-align:right;white-space:nowrap;">
                            <button type="button" class="btn btn-secondary btn-sm js-admin-view" data-user-id="${escape(stu.id)}">View</button>
                            <button type="button" class="btn btn-outline-danger btn-sm js-admin-remove-user" data-user-id="${escape(stu.id)}" data-user-name="${escape(stu.fullName)}">Remove</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Review Moderation (${reviews.length})</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Reviewer</th>
                  <th>Reviewee</th>
                  <th>Skill &amp; Rating</th>
                  <th>Comment</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${reviews.length === 0
                  ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No reviews on the platform yet.</td></tr>'
                  : reviews.map(rev => {
                      const reviewer = storage.getUserById(rev.reviewerId);
                      const reviewee = storage.getUserById(rev.revieweeId);
                      return `
                        <tr>
                          <td>${escape(reviewer ? reviewer.fullName : 'Deleted User')}</td>
                          <td>${escape(reviewee ? reviewee.fullName : 'Deleted User')}</td>
                          <td>
                            <div style="font-weight:600;">${escape(rev.skill || 'Swap')}</div>
                            ${app.renderStarsHtml(rev.rating)}
                          </td>
                          <td style="max-width:340px;">${escape(rev.comment)}</td>
                          <td style="text-align:right;">
                            <button type="button" class="btn btn-outline-danger btn-sm js-admin-remove-review" data-review-id="${escape(rev.id)}">Remove Review</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;

      // Bind search
      const searchInput = document.getElementById('admin-student-search');
      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          const val = e.target.value;
          const cursor = e.target.selectionStart;
          renderAdminDashboard(val);
          const nextInput = document.getElementById('admin-student-search');
          if (nextInput) {
            nextInput.focus();
            nextInput.setSelectionRange(cursor, cursor);
          }
        });
      }

      // Bind View Profile
      root.querySelectorAll('.js-admin-view').forEach(btn => {
        btn.addEventListener('click', () => {
          app.openStudentProfileModal(btn.getAttribute('data-user-id'));
        });
      });

      // Bind Remove Student
      root.querySelectorAll('.js-admin-remove-user').forEach(btn => {
        btn.addEventListener('click', () => {
          const uid = btn.getAttribute('data-user-id');
          const uname = btn.getAttribute('data-user-name');
          if (!window.confirm(`Remove student profile "${uname}" and their associated requests/reviews?`)) return;
          storage.deleteUser(uid);
          app.showToast(`Removed student profile: ${uname}`, 'info');
          renderAdminDashboard(document.getElementById('admin-student-search')?.value || '');
        });
      });

      // Bind Remove Review
      root.querySelectorAll('.js-admin-remove-review').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-review-id');
          if (!window.confirm('Remove this review permanently?')) return;
          const updated = storage.getReviews().filter(r => r.id !== rid);
          storage.saveReviews(updated);
          app.showToast('Review removed.', 'info');
          renderAdminDashboard(document.getElementById('admin-student-search')?.value || '');
        });
      });

      // Bind Reset Demo Data
      const resetBtn = document.getElementById('admin-reset-demo-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', async () => {
          if (!window.confirm('Reset all SkillSwap data (users, requests, reviews, notifications) back to the initial demo state?')) return;
          await storage.ensureSeeded(true);
          // Re-authenticate demo admin so admin stays logged in cleanly
          const admin = storage.getUserByEmail('admin@skillswap.edu');
          if (admin) {
            storage.setSession({ userId: admin.id, role: 'admin', loginAt: Date.now() });
          }
          app.showToast('Demo data restored to clean initial state!', 'success');
          renderAdminDashboard('');
        });
      }
    }

    renderAdminDashboard('');
  }

  window.SkillSwapAdmin = {
    initAdminPage
  };
})(window);
