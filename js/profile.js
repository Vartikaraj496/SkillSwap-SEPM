/**
 * SkillSwap - Student Profile Page Controller
 * Allows viewing and editing profile info, college details, teaching/learning skills,
 * local image upload with client-side canvas compression for safe LocalStorage persistence,
 * and viewing received ratings & reviews.
 */
(function (window) {
  'use strict';

  function resizeImageToDataUrl(file, maxSize) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const size = maxSize || 240;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > size) {
              height = Math.round((height * size) / width);
              width = size;
            }
          } else if (height > size) {
            width = Math.round((width * size) / height);
            height = size;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function initProfilePage() {
    let currentUser = await window.SkillSwapApp.initShell();
    if (!currentUser) {
      window.location.href = 'login.html?redirect=profile.html';
      return;
    }

    const storage = window.SkillSwapStorage;
    const app = window.SkillSwapApp;
    const escape = app.escapeHtml;

    let draftAvatar = currentUser.avatar || '';

    function renderSidebar() {
      const user = storage.getCurrentUser();
      const ratingStats = storage.getUserRatingStats(user.id);
      const completedCount = storage.getRequests().filter(
        r => (r.fromUserId === user.id || r.toUserId === user.id) && r.completed
      ).length;

      const previewUser = { ...user, avatar: draftAvatar };
      document.getElementById('profile-avatar-preview').innerHTML = app.renderAvatar(previewUser, 'avatar-xl');
      document.getElementById('profile-sidebar-name').textContent = user.fullName;
      document.getElementById('profile-sidebar-college').textContent = user.college;
      document.getElementById('profile-sidebar-email').textContent = user.email;
      document.getElementById('profile-sidebar-stats').innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;padding-top:16px;border-top:1px solid var(--border-subtle);">
          <div>
            <div style="font-size:1.25rem;font-weight:800;">${ratingStats.count > 0 ? `${ratingStats.average} &#9733;` : 'New'}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">${ratingStats.count} Review${ratingStats.count === 1 ? '' : 's'}</div>
          </div>
          <div>
            <div style="font-size:1.25rem;font-weight:800;">${completedCount}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">Completed Swaps</div>
          </div>
        </div>
      `;

      // Render reviews received
      const reviewsContainer = document.getElementById('profile-reviews-list');
      if (ratingStats.reviews.length === 0) {
        reviewsContainer.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">No reviews received yet. Complete a skill exchange to earn your first peer rating!</p>';
      } else {
        reviewsContainer.innerHTML = ratingStats.reviews.map(rev => {
          const reviewer = storage.getUserById(rev.reviewerId);
          return `
            <div class="review-card">
              <div class="review-top">
                <div style="display:flex;align-items:center;gap:10px;">
                  ${app.renderAvatar(reviewer, 'avatar-xs')}
                  <div>
                    <strong style="font-size:0.9rem;">${escape(reviewer ? reviewer.fullName : 'Student')}</strong>
                    <div style="font-size:0.76rem;color:var(--text-muted);">Skill: ${escape(rev.skill || 'Exchange')} &bull; ${window.SkillSwapNotifications.formatRelativeTime(rev.createdAt)}</div>
                  </div>
                </div>
                ${app.renderStarsHtml(rev.rating)}
              </div>
              <p style="font-size:0.88rem;color:var(--text-secondary);">${escape(rev.comment)}</p>
            </div>
          `;
        }).join('');
      }
    }

    // Populate form fields
    document.getElementById('prof-name').value = currentUser.fullName || '';
    document.getElementById('prof-college').value = currentUser.college || '';
    document.getElementById('prof-bio').value = currentUser.bio || '';

    const teachEditor = window.SkillSwapAuth.createTagEditor({
      containerId: 'prof-teach-editor',
      initialSkills: currentUser.teachSkills || [],
      tagClass: 'skill-tag-teach',
      suggestions: ['Python', 'Graphic Design', 'JavaScript', 'UI/UX Design', 'Calculus', 'Video Editing', 'Public Speaking', 'SQL'],
      placeholder: 'Add a skill you can teach...'
    });

    const learnEditor = window.SkillSwapAuth.createTagEditor({
      containerId: 'prof-learn-editor',
      initialSkills: currentUser.learnSkills || [],
      tagClass: 'skill-tag-learn',
      suggestions: ['Figma', 'Python', 'HTML & CSS', 'Japanese', 'Spanish', 'Machine Learning', 'Photography', 'Acoustic Guitar'],
      placeholder: 'Add a skill you want to learn...'
    });

    renderSidebar();

    // Local image upload handler
    const fileInput = document.getElementById('prof-avatar-input');
    const removeAvatarBtn = document.getElementById('prof-remove-avatar-btn');

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        app.showToast('Please select a valid image file (PNG, JPG, WebP).', 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        app.showToast('Please choose an image smaller than 5 MB.', 'warning');
        return;
      }
      try {
        draftAvatar = await resizeImageToDataUrl(file, 240);
        renderSidebar();
        app.showToast('Photo preview updated. Click "Save Profile Changes" to persist!', 'info');
      } catch (err) {
        app.showToast(err.message || 'Could not process image.', 'error');
      }
    });

    removeAvatarBtn.addEventListener('click', () => {
      draftAvatar = '';
      fileInput.value = '';
      renderSidebar();
      app.showToast('Reverted to generated avatar. Save changes to apply.', 'info');
    });

    // Save profile changes
    document.getElementById('profile-edit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('profile-form-alert');
      alertBox.innerHTML = '';

      const fullName = document.getElementById('prof-name').value.trim();
      const college = document.getElementById('prof-college').value.trim();
      const bio = document.getElementById('prof-bio').value.trim();
      teachEditor.commitPending();
      learnEditor.commitPending();
      const teachSkills = teachEditor.getSkills();
      const learnSkills = learnEditor.getSkills();

      if (fullName.length < 2) {
        alertBox.innerHTML = '<div class="alert alert-danger">Full name must be at least 2 characters.</div>';
        return;
      }
      if (college.length < 2) {
        alertBox.innerHTML = '<div class="alert alert-danger">Please enter your college or university name.</div>';
        return;
      }
      if (teachSkills.length === 0) {
        alertBox.innerHTML = '<div class="alert alert-danger">Please keep at least one teaching skill.</div>';
        return;
      }
      if (learnSkills.length === 0) {
        alertBox.innerHTML = '<div class="alert alert-danger">Please keep at least one learning interest.</div>';
        return;
      }

      const freshUser = storage.getCurrentUser();
      const updated = {
        ...freshUser,
        fullName,
        college,
        bio,
        teachSkills,
        learnSkills,
        avatar: draftAvatar
      };

      storage.updateUser(updated);
      storage.addActivity(updated.id, 'edit', 'Updated student profile and skill tags');

      if (window.SkillSwapMatching) {
        window.SkillSwapMatching.detectAndNotifyMatches(updated);
      }

      app.renderNavbar();
      renderSidebar();
      alertBox.innerHTML = '<div class="alert alert-success">Profile saved successfully! Your skill matches have been refreshed.</div>';
      app.showToast('Profile updated!', 'success');
    });
  }

  window.SkillSwapProfile = {
    initProfilePage
  };
})(window);
