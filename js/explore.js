/**
 * SkillSwap - Explore Skills Page Controller
 * Handles live search, category filters, skill-based filters, match-type filtering,
 * sorting options, and rendering student cards with compatibility scores.
 */
(function (window) {
  'use strict';

  async function initExplorePage() {
    const currentUser = await window.SkillSwapApp.initShell();
    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;

    const searchInput = document.getElementById('explore-search');
    const skillSelect = document.getElementById('explore-skill-filter');
    const matchFilterSelect = document.getElementById('explore-match-filter');
    const sortSelect = document.getElementById('explore-sort');
    const categoryPillsEl = document.getElementById('explore-category-pills');
    const gridEl = document.getElementById('explore-cards-grid');
    const countEl = document.getElementById('explore-result-count');
    const resetBtn = document.getElementById('explore-reset-filters');
    const summaryEl = document.getElementById('explore-match-summary');

    const params = new URLSearchParams(window.location.search);
    let activeCategory = params.get('category') || 'all';
    if (params.get('search')) {
      searchInput.value = params.get('search');
    }

    if (!currentUser) {
      summaryEl.innerHTML = `<a href="login.html?redirect=explore.html" class="btn btn-soft btn-sm">Log in to unlock personalized % match scores</a>`;
      matchFilterSelect.disabled = true;
      if (sortSelect.value === 'match') sortSelect.value = 'rating';
    } else if (currentUser.role !== 'admin') {
      summaryEl.innerHTML = `<span class="badge badge-direct">Matching for: ${(currentUser.learnSkills || []).slice(0, 3).map(escape).join(', ') || 'All skills'}</span>`;
    }

    // Populate unique teaching skills dropdown
    const allStudents = storage.getStudents();
    const uniqueTeachSkills = new Set();
    allStudents.forEach(s => (s.teachSkills || []).forEach(sk => uniqueTeachSkills.add(sk.trim())));
    const sortedSkills = Array.from(uniqueTeachSkills).sort((a, b) => a.localeCompare(b));
    sortedSkills.forEach(sk => {
      const opt = document.createElement('option');
      opt.value = sk;
      opt.textContent = sk;
      skillSelect.appendChild(opt);
    });

    function renderCategoryPills() {
      const pills = [
        { id: 'all', name: 'All Categories' },
        ...storage.SKILL_CATEGORIES.map(c => ({ id: c.id, name: c.name }))
      ];
      categoryPillsEl.innerHTML = pills.map(p => `
        <button type="button" class="filter-pill ${activeCategory === p.id ? 'active' : ''}" data-cat-id="${escape(p.id)}">
          ${escape(p.name)}
        </button>
      `).join('');

      categoryPillsEl.querySelectorAll('.filter-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCategory = btn.getAttribute('data-cat-id');
          renderCategoryPills();
          renderResults();
        });
      });
    }

    function renderResults() {
      const query = searchInput.value.trim().toLowerCase();
      const selectedSkill = skillSelect.value.trim().toLowerCase();
      const matchMode = matchFilterSelect.value;
      const sortMode = sortSelect.value;

      const hasActiveFilters = Boolean(query || selectedSkill || activeCategory !== 'all' || matchMode !== 'all');
      resetBtn.classList.toggle('hidden', !hasActiveFilters);

      let items = window.SkillSwapMatching.getRankedMatches(currentUser);

      // Filter by search query (name, college, bio, teachSkills, learnSkills)
      if (query) {
        items = items.filter(({ student }) => {
          const hay = [
            student.fullName,
            student.college,
            student.bio,
            ...(student.teachSkills || []),
            ...(student.learnSkills || [])
          ].join(' ').toLowerCase();
          return hay.includes(query);
        });
      }

      // Filter by category (matches student's teaching skills in that category)
      if (activeCategory !== 'all') {
        items = items.filter(({ student }) =>
          (student.teachSkills || []).some(sk => storage.categorizeSkill(sk) === activeCategory)
        );
      }

      // Filter by specific teaching skill
      if (selectedSkill) {
        items = items.filter(({ student }) =>
          (student.teachSkills || []).some(sk => sk.toLowerCase() === selectedSkill)
        );
      }

      // Filter by match mode
      if (currentUser && matchMode === 'can_teach_me') {
        items = items.filter(({ match }) => match.theyTeachYouWant.length > 0);
      } else if (currentUser && matchMode === 'mutual') {
        items = items.filter(({ match }) => match.isMutual);
      }

      // Sort
      items.sort((a, b) => {
        if (sortMode === 'match') {
          if (b.match.score !== a.match.score) return b.match.score - a.match.score;
        } else if (sortMode === 'rating') {
          const ra = storage.getUserRatingStats(a.student.id).average;
          const rb = storage.getUserRatingStats(b.student.id).average;
          if (rb !== ra) return rb - ra;
        } else if (sortMode === 'skills') {
          const sa = (a.student.teachSkills || []).length;
          const sb = (b.student.teachSkills || []).length;
          if (sb !== sa) return sb - sa;
        } else if (sortMode === 'name') {
          return a.student.fullName.localeCompare(b.student.fullName);
        } else if (sortMode === 'recent') {
          return (b.student.joinedAt || 0) - (a.student.joinedAt || 0);
        }
        return b.match.score - a.match.score;
      });

      countEl.textContent = `Showing ${items.length} student${items.length === 1 ? '' : 's'}`;

      if (items.length === 0) {
        gridEl.innerHTML = `
          <div class="empty-state" style="grid-column:1 / -1;">
            <div class="empty-state-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </div>
            <h3>No matching students found</h3>
            <p>Try clearing a skill filter or searching a broader keyword like "Python", "Design", or "Spanish".</p>
            <button type="button" id="empty-reset-btn" class="btn btn-primary btn-sm">Clear All Filters</button>
          </div>
        `;
        const emptyBtn = document.getElementById('empty-reset-btn');
        if (emptyBtn) emptyBtn.addEventListener('click', resetAllFilters);
        return;
      }

      gridEl.innerHTML = items.map(({ student, match }) =>
        app.buildStudentCardHtml(student, match, currentUser)
      ).join('');
      app.bindStudentCardActions(gridEl);
    }

    function resetAllFilters() {
      searchInput.value = '';
      skillSelect.value = '';
      matchFilterSelect.value = 'all';
      activeCategory = 'all';
      sortSelect.value = currentUser ? 'match' : 'rating';
      renderCategoryPills();
      renderResults();
    }

    searchInput.addEventListener('input', renderResults);
    skillSelect.addEventListener('change', renderResults);
    matchFilterSelect.addEventListener('change', renderResults);
    sortSelect.addEventListener('change', renderResults);
    resetBtn.addEventListener('click', resetAllFilters);
    document.addEventListener('skillswap:requestCreated', renderResults);

    renderCategoryPills();
    renderResults();
  }

  window.SkillSwapExplore = {
    initExplorePage
  };
})(window);
