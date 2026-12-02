/**
 * SkillSwap - Authentication Module (Registration & Login)
 * Validates inputs, prevents duplicate emails, hashes passwords with Web Crypto API,
 * manages sessions in LocalStorage, and supports quick demo accounts.
 */
(function (window) {
  'use strict';

  const AVATAR_COLORS = ['#6D28D9', '#4F46E5', '#5B21B6', '#3730A3', '#7C3AED', '#4338CA'];

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function getRedirectTarget(defaultPage) {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (redirect && /^[a-zA-Z0-9_\-]+\.html$/.test(redirect)) {
      return redirect;
    }
    return defaultPage;
  }

  /**
   * Reusable interactive skill-tag editor for forms (Register & Profile)
   */
  function createTagEditor(config) {
    const {
      containerId,
      initialSkills,
      tagClass,
      suggestions,
      placeholder
    } = config;

    const root = document.getElementById(containerId);
    if (!root) return null;

    let skills = Array.isArray(initialSkills) ? [...initialSkills] : [];

    function render() {
      const tagsHtml = skills.length > 0
        ? skills.map((skill, idx) => `
            <span class="skill-tag ${tagClass}">
              ${window.SkillSwapApp.escapeHtml(skill)}
              <button type="button" class="skill-tag-remove" data-remove-idx="${idx}" aria-label="Remove ${window.SkillSwapApp.escapeHtml(skill)}">&times;</button>
            </span>
          `).join('')
        : '<span style="font-size:0.82rem;color:var(--text-muted);">No skills added yet. Type below or click a suggestion.</span>';

      const unusedSuggestions = (suggestions || []).filter(
        s => !skills.some(existing => existing.toLowerCase() === s.toLowerCase())
      ).slice(0, 7);

      root.innerHTML = `
        <div class="tag-input-box">
          <div class="skill-tags" data-tags-list>${tagsHtml}</div>
          <div class="tag-input-row">
            <input type="text" class="form-control" data-tag-input placeholder="${window.SkillSwapApp.escapeHtml(placeholder || 'Add a skill and press Enter')}" />
            <button type="button" class="btn btn-soft btn-sm" data-tag-add-btn>Add</button>
          </div>
          ${unusedSuggestions.length > 0 ? `
            <div class="tag-suggestions">
              ${unusedSuggestions.map(s => `<button type="button" class="suggestion-chip" data-suggest="${window.SkillSwapApp.escapeHtml(s)}">+ ${window.SkillSwapApp.escapeHtml(s)}</button>`).join('')}
            </div>
          ` : ''}
        </div>
      `;

      const input = root.querySelector('[data-tag-input]');
      const addBtn = root.querySelector('[data-tag-add-btn]');

      function addSkill(val) {
        const clean = (val || '').trim();
        if (!clean) return;
        if (clean.length > 40) {
          window.SkillSwapApp.showToast('Skill name should be 40 characters or less.', 'warning');
          return;
        }
        if (skills.some(s => s.toLowerCase() === clean.toLowerCase())) {
          window.SkillSwapApp.showToast(`"${clean}" is already in your list.`, 'info');
          input.value = '';
          return;
        }
        skills.push(clean);
        render();
        const nextInput = root.querySelector('[data-tag-input]');
        if (nextInput) nextInput.focus();
      }

      addBtn.addEventListener('click', () => addSkill(input.value));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          addSkill(input.value.replace(/,/g, ''));
        }
      });

      root.querySelectorAll('[data-remove-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-remove-idx'));
          skills.splice(idx, 1);
          render();
        });
      });

      root.querySelectorAll('[data-suggest]').forEach(chip => {
        chip.addEventListener('click', () => {
          addSkill(chip.getAttribute('data-suggest'));
        });
      });
    }

    render();

    return {
      commitPending: () => {
        const input = root.querySelector('[data-tag-input]');
        if (input && input.value.trim()) {
          const parts = input.value.split(',').map(s => s.trim()).filter(Boolean);
          parts.forEach(p => {
            if (p.length <= 40 && !skills.some(s => s.toLowerCase() === p.toLowerCase())) {
              skills.push(p);
            }
          });
          render();
        }
      },
      getSkills: () => [...skills],
      setSkills: (next) => {
        skills = Array.isArray(next) ? [...next] : [];
        render();
      }
    };
  }

  async function initLoginPage() {
    const user = await window.SkillSwapApp.initShell();
    if (user) {
      window.location.href = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      return;
    }

    const form = document.getElementById('login-form');
    const emailEl = document.getElementById('login-email');
    const passwordEl = document.getElementById('login-password');
    const alertBox = document.getElementById('login-alert');

    async function performLogin(email, password) {
      const storage = window.SkillSwapStorage;
      const found = storage.getUserByEmail(email);
      if (!found) {
        alertBox.innerHTML = '<div class="alert alert-danger">No account found with that email address.</div>';
        return;
      }

      const ok = await storage.verifyPassword(password, found.passwordHash, found.passwordSalt);
      if (!ok) {
        alertBox.innerHTML = '<div class="alert alert-danger">Incorrect password. Please try again.</div>';
        return;
      }

      storage.setSession({
        userId: found.id,
        role: found.role,
        loginAt: Date.now()
      });

      window.SkillSwapApp.showToast(`Welcome back, ${found.fullName}!`, 'success');
      const target = found.role === 'admin' ? 'admin.html' : getRedirectTarget('dashboard.html');
      setTimeout(() => {
        window.location.href = target;
      }, 350);
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.innerHTML = '';
        document.getElementById('login-email-error').textContent = '';
        document.getElementById('login-password-error').textContent = '';

        const email = emailEl.value.trim();
        const password = passwordEl.value;
        let valid = true;

        if (!email || !isValidEmail(email)) {
          document.getElementById('login-email-error').textContent = 'Please enter a valid email address.';
          valid = false;
        }
        if (!password) {
          document.getElementById('login-password-error').textContent = 'Please enter your password.';
          valid = false;
        }
        if (!valid) return;

        await performLogin(email, password);
      });
    }

    // Demo quick-login buttons for effortless presentation
    document.querySelectorAll('[data-demo-email]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const demoEmail = btn.getAttribute('data-demo-email');
        const demoPass = btn.getAttribute('data-demo-role') === 'admin'
          ? window.SkillSwapStorage.DEMO_PASSWORD_ADMIN
          : window.SkillSwapStorage.DEMO_PASSWORD_STUDENT;
        emailEl.value = demoEmail;
        passwordEl.value = demoPass;
        await performLogin(demoEmail, demoPass);
      });
    });
  }

  async function initRegisterPage() {
    const user = await window.SkillSwapApp.initShell();
    if (user) {
      window.location.href = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      return;
    }

    const teachEditor = createTagEditor({
      containerId: 'reg-teach-editor',
      initialSkills: [],
      tagClass: 'skill-tag-teach',
      suggestions: ['Python', 'Graphic Design', 'JavaScript', 'UI/UX Design', 'Public Speaking', 'Statistics', 'Video Editing', 'Excel & Analytics'],
      placeholder: 'e.g. Python, Figma, Calculus...'
    });

    const learnEditor = createTagEditor({
      containerId: 'reg-learn-editor',
      initialSkills: [],
      tagClass: 'skill-tag-learn',
      suggestions: ['Graphic Design', 'Python', 'HTML & CSS', 'Japanese', 'Acoustic Guitar', 'Figma', 'Machine Learning', 'Spanish'],
      placeholder: 'e.g. Graphic Design, Spanish...'
    });

    const form = document.getElementById('register-form');
    const alertBox = document.getElementById('register-alert');

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.innerHTML = '';

        const fullName = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim().toLowerCase();
        const college = document.getElementById('reg-college').value.trim();
        const password = document.getElementById('reg-password').value;
        const bio = document.getElementById('reg-bio').value.trim();
        teachEditor.commitPending();
        learnEditor.commitPending();
        const teachSkills = teachEditor.getSkills();
        const learnSkills = learnEditor.getSkills();

        // Clear errors
        ['reg-name-error', 'reg-email-error', 'reg-college-error', 'reg-password-error', 'reg-teach-error', 'reg-learn-error'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.textContent = '';
        });

        let valid = true;
        if (fullName.length < 2) {
          document.getElementById('reg-name-error').textContent = 'Please enter your full name (at least 2 characters).';
          valid = false;
        }
        if (!email || !isValidEmail(email)) {
          document.getElementById('reg-email-error').textContent = 'Please enter a valid college or personal email.';
          valid = false;
        } else if (window.SkillSwapStorage.getUserByEmail(email)) {
          document.getElementById('reg-email-error').textContent = 'An account with this email already exists.';
          alertBox.innerHTML = '<div class="alert alert-danger">This email is already registered. Please <a href="login.html" style="text-decoration:underline;">log in instead</a>.</div>';
          valid = false;
        }
        if (college.length < 2) {
          document.getElementById('reg-college-error').textContent = 'Please enter your college or university name.';
          valid = false;
        }
        if (password.length < 6) {
          document.getElementById('reg-password-error').textContent = 'Password must be at least 6 characters long.';
          valid = false;
        }
        if (teachSkills.length === 0) {
          document.getElementById('reg-teach-error').textContent = 'Please add at least one skill you can teach.';
          valid = false;
        }
        if (learnSkills.length === 0) {
          document.getElementById('reg-learn-error').textContent = 'Please add at least one skill you want to learn.';
          valid = false;
        }

        if (!valid) return;

        const storage = window.SkillSwapStorage;
        const { hash, salt } = await storage.hashPassword(password);
        const newUser = {
          id: storage.generateId('stu'),
          fullName,
          email,
          college,
          bio: bio || `Student at ${college} eager to teach ${teachSkills.slice(0, 2).join(' & ')} and learn ${learnSkills.slice(0, 2).join(' & ')}.`,
          teachSkills,
          learnSkills,
          role: 'student',
          avatar: '',
          avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
          passwordHash: hash,
          passwordSalt: salt,
          joinedAt: Date.now()
        };

        const users = storage.getUsers();
        users.push(newUser);
        storage.saveUsers(users);

        storage.setSession({
          userId: newUser.id,
          role: newUser.role,
          loginAt: Date.now()
        });

        storage.addActivity(newUser.id, 'spark', 'Joined SkillSwap and created your student profile');

        if (window.SkillSwapMatching) {
          window.SkillSwapMatching.detectAndNotifyMatches(newUser);
        }

        window.SkillSwapApp.showToast('Account created! Discovering your best skill matches...', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 450);
      });
    }
  }

  window.SkillSwapAuth = {
    createTagEditor,
    initLoginPage,
    initRegisterPage
  };
})(window);
