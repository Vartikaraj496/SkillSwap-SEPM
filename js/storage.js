/**
 * SkillSwap - LocalStorage Data Management & Seed Module
 * Handles all persistent client-side data, password hashing via Web Crypto API
 * (with pure-JS SHA-256 fallback for restricted file:// contexts),
 * skill categories, and demo data seeding.
 */
(function (window) {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'skillswap_users_v1',
    SESSION: 'skillswap_session_v1',
    REQUESTS: 'skillswap_requests_v1',
    REVIEWS: 'skillswap_reviews_v1',
    NOTIFICATIONS: 'skillswap_notifications_v1',
    ACTIVITIES: 'skillswap_activities_v1',
    THEME: 'skillswap_theme_v1',
    SEEDED: 'skillswap_seeded_v1'
  };

  const SKILL_CATEGORIES = [
    {
      id: 'programming',
      name: 'Programming & Tech',
      icon: 'code',
      description: 'Python, Web Dev, Data Structures, AI/ML, Git & Mobile Apps',
      skills: ['Python', 'JavaScript', 'HTML & CSS', 'React Basics', 'Data Structures', 'SQL', 'C++', 'Java', 'Machine Learning', 'Git & GitHub', 'Flutter', 'Cybersecurity']
    },
    {
      id: 'design',
      name: 'Design & Creative',
      icon: 'palette',
      description: 'UI/UX, Figma, Graphic Design, Video Editing & Illustration',
      skills: ['Graphic Design', 'UI/UX Design', 'Figma', 'Adobe Photoshop', 'Canva Pro', 'Video Editing', '3D Modeling', 'Motion Graphics', 'Photography', 'Digital Illustration']
    },
    {
      id: 'academics',
      name: 'Academics & Science',
      icon: 'book',
      description: 'Calculus, Statistics, Physics, Technical Writing & Research',
      skills: ['Calculus', 'Statistics', 'Linear Algebra', 'Physics', 'Organic Chemistry', 'Academic Writing', 'LaTeX', 'Research Methods', 'Economics']
    },
    {
      id: 'languages',
      name: 'Languages & Comm',
      icon: 'globe',
      description: 'Public Speaking, Spanish, Japanese, French & Debate',
      skills: ['Public Speaking', 'Spanish', 'Japanese', 'French', 'German', 'Creative Writing', 'Debate', 'Technical Presentation']
    },
    {
      id: 'business',
      name: 'Career & Business',
      icon: 'briefcase',
      description: 'Resume Building, Excel, Product Management & Marketing',
      skills: ['Excel & Analytics', 'Digital Marketing', 'Resume & Interview Prep', 'Product Management', 'Financial Literacy', 'SEO', 'Content Strategy']
    },
    {
      id: 'music',
      name: 'Music & Lifestyle',
      icon: 'music',
      description: 'Guitar, Piano, Music Production, Chess & Mindfulness',
      skills: ['Acoustic Guitar', 'Piano', 'Music Production', 'Vocal Training', 'Chess Strategy', 'Sketching']
    }
  ];

  // Lookup map for categorizing arbitrary user-entered skills
  const SKILL_CATEGORY_MAP = {};
  SKILL_CATEGORIES.forEach(cat => {
    cat.skills.forEach(skill => {
      SKILL_CATEGORY_MAP[skill.toLowerCase()] = cat.id;
    });
  });

  function categorizeSkill(skillName) {
    if (!skillName) return 'programming';
    const lower = skillName.trim().toLowerCase();
    if (SKILL_CATEGORY_MAP[lower]) return SKILL_CATEGORY_MAP[lower];
    if (/python|java|js|javascript|code|html|css|sql|c\+\+|react|node|web|data|algo|ml|ai|git|linux|cloud|flutter|android/.test(lower)) return 'programming';
    if (/design|figma|ui|ux|photoshop|illustrator|video|photo|draw|art|3d|blender|canva|edit|motion/.test(lower)) return 'design';
    if (/math|calc|stat|physics|chem|bio|research|latex|econ|essay|thesis/.test(lower)) return 'academics';
    if (/speak|spanish|french|japanese|german|korean|mandarin|english|writ|debate|language/.test(lower)) return 'languages';
    if (/excel|market|finance|business|resume|interview|product|seo|pitch|startup|manage/.test(lower)) return 'business';
    if (/guitar|piano|music|sing|vocal|drum|chess|violin|dj|audio/.test(lower)) return 'music';
    return 'programming';
  }

  function getCategoryInfo(categoryId) {
    return SKILL_CATEGORIES.find(c => c.id === categoryId) || SKILL_CATEGORIES[0];
  }

  // Pure-JS SHA-256 fallback in case window.crypto.subtle is unavailable (e.g. non-secure context)
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;

    let hash = sha256Fallback.h = sha256Fallback.h || [];
    const k = sha256Fallback.k = sha256Fallback.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8);

    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);

    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  /**
   * Hash password securely using Web Crypto API SHA-256 with salt.
   */
  async function hashPassword(password, salt) {
    const useSalt = salt || generateId('salt');
    const payload = `${useSalt}:${password}`;
    let hashHex = '';

    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(payload);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {
        hashHex = sha256Fallback(unescape(encodeURIComponent(payload)));
      }
    } else {
      hashHex = sha256Fallback(unescape(encodeURIComponent(payload)));
    }
    return { hash: hashHex, salt: useSalt };
  }

  async function verifyPassword(password, storedHash, salt) {
    const result = await hashPassword(password, salt);
    return result.hash === storedHash;
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).substring(2, 8);
    const ts = Date.now().toString(36);
    return `${prefix || 'id'}_${ts}_${rand}`;
  }

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error('SkillSwap storage read error:', key, err);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('SkillSwap storage write error:', key, err);
      return false;
    }
  }

  // Deterministic precomputed seeded hashes for fast synchronous seed
  // Still created via hashPassword at runtime if not yet seeded, or via async ensureSeeded
  const DEMO_PASSWORD_STUDENT = 'Skill@123';
  const DEMO_PASSWORD_ADMIN = 'Admin@123';

  function buildInitialSeedData() {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    const rawStudents = [
      {
        id: 'stu_aarav',
        fullName: 'Aarav Mehta',
        email: 'aarav@campus.edu',
        college: 'National Institute of Technology',
        bio: 'CS junior passionate about Python automation, backend APIs, and clean data visualizations. Looking to level up my visual design eye for hackathons!',
        teachSkills: ['Python', 'Data Structures', 'SQL', 'Git & GitHub'],
        learnSkills: ['Graphic Design', 'UI/UX Design', 'Figma'],
        role: 'student',
        avatar: '',
        avatarColor: '#6D28D9',
        joinedAt: now - 18 * day
      },
      {
        id: 'stu_ananya',
        fullName: 'Ananya Sharma',
        email: 'ananya@design.edu',
        college: 'Srishti Institute of Art & Design',
        bio: 'Visual communication major crafting brand systems and interactive prototypes. Excited to automate repetitive design tasks with Python!',
        teachSkills: ['Graphic Design', 'Figma', 'UI/UX Design', 'Adobe Photoshop'],
        learnSkills: ['Python', 'HTML & CSS', 'JavaScript'],
        role: 'student',
        avatar: '',
        avatarColor: '#4F46E5',
        joinedAt: now - 16 * day
      },
      {
        id: 'stu_rohan',
        fullName: 'Rohan Kulkarni',
        email: 'rohan@techuniv.edu',
        college: 'Delhi Technological University',
        bio: 'Frontend enthusiast & campus debate club president. Happy to help with JavaScript projects in exchange for guitar or video editing lessons.',
        teachSkills: ['JavaScript', 'HTML & CSS', 'React Basics', 'Public Speaking'],
        learnSkills: ['Video Editing', 'Acoustic Guitar', 'Motion Graphics'],
        role: 'student',
        avatar: '',
        avatarColor: '#7C3AED',
        joinedAt: now - 14 * day
      },
      {
        id: 'stu_maya',
        fullName: 'Maya Lin',
        email: 'maya@stateuniv.edu',
        college: 'State University of Engineering',
        bio: 'Data science sophomore who loves teaching Statistics and Calculus clearly. Hoping to learn conversational Japanese and digital illustration.',
        teachSkills: ['Statistics', 'Calculus', 'Excel & Analytics', 'Machine Learning'],
        learnSkills: ['Japanese', 'Digital Illustration', 'Public Speaking'],
        role: 'student',
        avatar: '',
        avatarColor: '#5B21B6',
        joinedAt: now - 12 * day
      },
      {
        id: 'stu_kabir',
        fullName: 'Kabir Verma',
        email: 'kabir@mediaarts.edu',
        college: 'Xavier Institute of Communications',
        bio: 'Filmmaker & campus podcast producer. I edit reels, short docs, and color grade in Premiere. Want to build my own portfolio site!',
        teachSkills: ['Video Editing', 'Motion Graphics', 'Photography', 'Acoustic Guitar'],
        learnSkills: ['HTML & CSS', 'JavaScript', 'UI/UX Design'],
        role: 'student',
        avatar: '',
        avatarColor: '#3730A3',
        joinedAt: now - 10 * day
      },
      {
        id: 'stu_priya',
        fullName: 'Priya Nair',
        email: 'priya@commerce.edu',
        college: 'Christ University',
        bio: 'Business analytics & finance student. I coach peers on Excel dashboards, case interviews, and pitch decks. Looking to learn Python & SQL.',
        teachSkills: ['Excel & Analytics', 'Resume & Interview Prep', 'Digital Marketing', 'Financial Literacy'],
        learnSkills: ['Python', 'SQL', 'Statistics'],
        role: 'student',
        avatar: '',
        avatarColor: '#6D28D9',
        joinedAt: now - 8 * day
      },
      {
        id: 'stu_kenji',
        fullName: 'Kenji Takahashi',
        email: 'kenji@globaluni.edu',
        college: 'Pacific International College',
        bio: 'Exchange student majoring in Industrial Design & Linguistics. Fluent in Japanese and loves sketching, Blender 3D, and lo-fi beat making.',
        teachSkills: ['Japanese', '3D Modeling', 'Digital Illustration', 'Music Production'],
        learnSkills: ['Data Structures', 'Machine Learning', 'Spanish'],
        role: 'student',
        avatar: '',
        avatarColor: '#4338CA',
        joinedAt: now - 6 * day
      },
      {
        id: 'stu_elena',
        fullName: 'Elena Rodriguez',
        email: 'elena@liberalarts.edu',
        college: 'Beacon Hill College',
        bio: 'Literature & Modern Languages senior. I host Spanish conversation circles and help with academic essays. Currently exploring Figma and Canva!',
        teachSkills: ['Spanish', 'Academic Writing', 'Creative Writing', 'Debate'],
        learnSkills: ['Figma', 'Canva Pro', 'Photography'],
        role: 'student',
        avatar: '',
        avatarColor: '#7C3AED',
        joinedAt: now - 4 * day
      },
      {
        id: 'admin_demo',
        fullName: 'SkillSwap Moderator',
        email: 'admin@skillswap.edu',
        college: 'SkillSwap Campus Administration',
        bio: 'Local prototype administrator account for moderating student listings, reviews, and platform analytics.',
        teachSkills: ['Product Management', 'Resume & Interview Prep'],
        learnSkills: ['UI/UX Design'],
        role: 'admin',
        avatar: '',
        avatarColor: '#0F172A',
        joinedAt: now - 30 * day
      }
    ];

    const requests = [
      {
        id: 'req_1',
        fromUserId: 'stu_aarav',
        toUserId: 'stu_ananya',
        skillRequested: 'Graphic Design',
        skillOffered: 'Python',
        message: 'Hi Ananya! I would love to learn Graphic Design principles & typography from you. Happy to help you get started with Python scripting in return!',
        status: 'Accepted',
        completed: true,
        createdAt: now - 7 * day,
        updatedAt: now - 5 * day
      },
      {
        id: 'req_2',
        fromUserId: 'stu_rohan',
        toUserId: 'stu_kabir',
        skillRequested: 'Video Editing',
        skillOffered: 'JavaScript',
        message: 'Hey Kabir, your short film edits look awesome! Want to trade 3 video editing sessions for JS & portfolio site building?',
        status: 'Accepted',
        completed: false,
        createdAt: now - 4 * day,
        updatedAt: now - 3 * day
      },
      {
        id: 'req_3',
        fromUserId: 'stu_priya',
        toUserId: 'stu_aarav',
        skillRequested: 'Python',
        skillOffered: 'Excel & Analytics',
        message: 'Hi Aarav! Trying to transition from Excel formulas to Pandas/Python. Would appreciate a peer study session this week.',
        status: 'Pending',
        completed: false,
        createdAt: now - 14 * hour,
        updatedAt: now - 14 * hour
      },
      {
        id: 'req_4',
        fromUserId: 'stu_ananya',
        toUserId: 'stu_rohan',
        skillRequested: 'JavaScript',
        skillOffered: 'UI/UX Design',
        message: 'Would love to understand DOM manipulation and animations so I can prototype real interfaces!',
        status: 'Pending',
        completed: false,
        createdAt: now - 6 * hour,
        updatedAt: now - 6 * hour
      },
      {
        id: 'req_5',
        fromUserId: 'stu_maya',
        toUserId: 'stu_kenji',
        skillRequested: 'Japanese',
        skillOffered: 'Machine Learning',
        message: 'Hi Kenji! I noticed you want to learn Machine Learning — I can walk you through regression & neural nets if you help me practice Japanese!',
        status: 'Accepted',
        completed: true,
        createdAt: now - 5 * day,
        updatedAt: now - 2 * day
      }
    ];

    const reviews = [
      {
        id: 'rev_1',
        exchangeId: 'req_1',
        reviewerId: 'stu_aarav',
        revieweeId: 'stu_ananya',
        skill: 'Graphic Design',
        rating: 5,
        comment: 'Ananya broke down hierarchy, color contrast, and Figma auto-layout so clearly. Redesigned my entire hackathon deck in one weekend!',
        createdAt: now - 4 * day
      },
      {
        id: 'rev_2',
        exchangeId: 'req_1',
        reviewerId: 'stu_ananya',
        revieweeId: 'stu_aarav',
        skill: 'Python',
        rating: 5,
        comment: 'Aarav is super patient! We wrote my first Python image-renaming script together and everything finally clicked.',
        createdAt: now - 4 * day + hour
      },
      {
        id: 'rev_3',
        exchangeId: 'req_5',
        reviewerId: 'stu_maya',
        revieweeId: 'stu_kenji',
        skill: 'Japanese',
        rating: 5,
        comment: 'Fun, practical conversation sessions with cultural context. Highly recommend swapping skills with Kenji!',
        createdAt: now - 2 * day
      },
      {
        id: 'rev_4',
        exchangeId: 'req_5',
        reviewerId: 'stu_kenji',
        revieweeId: 'stu_maya',
        skill: 'Machine Learning',
        rating: 4,
        comment: 'Maya explained linear regression and bias-variance tradeoff with clear visual intuition. Great peer tutor.',
        createdAt: now - 2 * day + 2 * hour
      }
    ];

    const notifications = [
      {
        id: 'notif_1',
        userId: 'stu_aarav',
        type: 'request_received',
        title: 'New Learning Request',
        message: 'Priya Nair requested to learn Python from you.',
        link: 'requests.html',
        read: false,
        createdAt: now - 14 * hour
      },
      {
        id: 'notif_2',
        userId: 'stu_aarav',
        type: 'new_match',
        title: '98% Mutual Match Found',
        message: 'Ananya Sharma teaches Graphic Design & UI/UX and wants to learn Python.',
        link: 'explore.html',
        read: true,
        createdAt: now - 3 * day
      },
      {
        id: 'notif_3',
        userId: 'stu_rohan',
        type: 'request_received',
        title: 'New Learning Request',
        message: 'Ananya Sharma requested to learn JavaScript from you.',
        link: 'requests.html',
        read: false,
        createdAt: now - 6 * hour
      },
      {
        id: 'notif_4',
        userId: 'stu_rohan',
        type: 'request_accepted',
        title: 'Request Accepted!',
        message: 'Kabir Verma accepted your Video Editing learning request.',
        link: 'requests.html',
        read: false,
        createdAt: now - 3 * day
      },
      {
        id: 'notif_5',
        userId: 'stu_ananya',
        type: 'request_accepted',
        title: 'Exchange Completed',
        message: 'Your skill swap with Aarav Mehta was completed and rated 5 stars.',
        link: 'profile.html',
        read: false,
        createdAt: now - 4 * day
      }
    ];

    const activities = [
      {
        id: 'act_1',
        userId: 'stu_aarav',
        icon: 'check',
        text: 'Completed Graphic Design <-> Python swap with Ananya Sharma',
        createdAt: now - 4 * day
      },
      {
        id: 'act_2',
        userId: 'stu_aarav',
        icon: 'star',
        text: 'Received a 5-star review from Ananya Sharma for Python',
        createdAt: now - 4 * day + hour
      },
      {
        id: 'act_3',
        userId: 'stu_aarav',
        icon: 'send',
        text: 'Received a learning request for Python from Priya Nair',
        createdAt: now - 14 * hour
      },
      {
        id: 'act_4',
        userId: 'stu_ananya',
        icon: 'send',
        text: 'Sent a learning request for JavaScript to Rohan Kulkarni',
        createdAt: now - 6 * hour
      },
      {
        id: 'act_5',
        userId: 'stu_rohan',
        icon: 'check',
        text: 'Kabir Verma accepted your Video Editing learning request',
        createdAt: now - 3 * day
      }
    ];

    return { rawStudents, requests, reviews, notifications, activities };
  }

  let seedPromise = null;

  async function ensureSeeded(forceReset) {
    if (!forceReset && window.localStorage.getItem(STORAGE_KEYS.SEEDED) === 'true') {
      const existingUsers = readJSON(STORAGE_KEYS.USERS, []);
      if (existingUsers.length > 0) return;
    }
    if (seedPromise && !forceReset) return seedPromise;

    seedPromise = (async () => {
      const { rawStudents, requests, reviews, notifications, activities } = buildInitialSeedData();
      const users = [];

      for (const stu of rawStudents) {
        const plain = stu.role === 'admin' ? DEMO_PASSWORD_ADMIN : DEMO_PASSWORD_STUDENT;
        const salt = `seed_${stu.id}`;
        const { hash } = await hashPassword(plain, salt);
        users.push({
          id: stu.id,
          fullName: stu.fullName,
          email: stu.email.toLowerCase(),
          college: stu.college,
          bio: stu.bio,
          teachSkills: stu.teachSkills,
          learnSkills: stu.learnSkills,
          role: stu.role,
          avatar: stu.avatar,
          avatarColor: stu.avatarColor,
          passwordHash: hash,
          passwordSalt: salt,
          joinedAt: stu.joinedAt
        });
      }

      writeJSON(STORAGE_KEYS.USERS, users);
      writeJSON(STORAGE_KEYS.REQUESTS, requests);
      writeJSON(STORAGE_KEYS.REVIEWS, reviews);
      writeJSON(STORAGE_KEYS.NOTIFICATIONS, notifications);
      writeJSON(STORAGE_KEYS.ACTIVITIES, activities);
      if (forceReset) {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
      window.localStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
      seedPromise = null;
    })();

    return seedPromise;
  }

  // CRUD helpers
  function getUsers() {
    return readJSON(STORAGE_KEYS.USERS, []);
  }

  function getStudents() {
    return getUsers().filter(u => u.role !== 'admin');
  }

  function saveUsers(users) {
    return writeJSON(STORAGE_KEYS.USERS, users);
  }

  function getUserById(id) {
    return getUsers().find(u => u.id === id) || null;
  }

  function getUserByEmail(email) {
    if (!email) return null;
    const norm = email.trim().toLowerCase();
    return getUsers().find(u => u.email.toLowerCase() === norm) || null;
  }

  function updateUser(updatedUser) {
    const users = getUsers();
    const idx = users.findIndex(u => u.id === updatedUser.id);
    if (idx === -1) return false;
    users[idx] = { ...users[idx], ...updatedUser };
    saveUsers(users);
    // Keep active session info fresh if needed
    const session = getSession();
    if (session && session.userId === updatedUser.id) {
      setSession({ userId: updatedUser.id, role: users[idx].role, loginAt: session.loginAt });
    }
    return true;
  }

  function deleteUser(userId) {
    const users = getUsers().filter(u => u.id !== userId);
    saveUsers(users);
    // Clean up requests, reviews, notifications, activities tied to removed user
    const requests = getRequests().filter(r => r.fromUserId !== userId && r.toUserId !== userId);
    saveRequests(requests);
    const reviews = getReviews().filter(rv => rv.reviewerId !== userId && rv.revieweeId !== userId);
    saveReviews(reviews);
    const notifications = getNotifications().filter(n => n.userId !== userId);
    saveNotifications(notifications);
    const activities = getActivities().filter(a => a.userId !== userId);
    saveActivities(activities);
    return true;
  }

  function getSession() {
    return readJSON(STORAGE_KEYS.SESSION, null);
  }

  function setSession(sessionObj) {
    if (!sessionObj) {
      window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      return;
    }
    writeJSON(STORAGE_KEYS.SESSION, sessionObj);
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session || !session.userId) return null;
    return getUserById(session.userId);
  }

  function getRequests() {
    return readJSON(STORAGE_KEYS.REQUESTS, []);
  }

  function saveRequests(requests) {
    return writeJSON(STORAGE_KEYS.REQUESTS, requests);
  }

  function getReviews() {
    return readJSON(STORAGE_KEYS.REVIEWS, []);
  }

  function saveReviews(reviews) {
    return writeJSON(STORAGE_KEYS.REVIEWS, reviews);
  }

  function getNotifications() {
    return readJSON(STORAGE_KEYS.NOTIFICATIONS, []);
  }

  function saveNotifications(notifications) {
    return writeJSON(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }

  function getActivities() {
    return readJSON(STORAGE_KEYS.ACTIVITIES, []);
  }

  function saveActivities(activities) {
    return writeJSON(STORAGE_KEYS.ACTIVITIES, activities);
  }

  function addActivity(userId, icon, text) {
    const activities = getActivities();
    activities.unshift({
      id: generateId('act'),
      userId,
      icon: icon || 'spark',
      text,
      createdAt: Date.now()
    });
    // Cap activity log at 200 items
    saveActivities(activities.slice(0, 200));
  }

  function getUserRatingStats(userId) {
    const reviews = getReviews().filter(r => r.revieweeId === userId);
    if (reviews.length === 0) {
      return { average: 0, count: 0, reviews: [] };
    }
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return {
      average: Number((sum / reviews.length).toFixed(1)),
      count: reviews.length,
      reviews: reviews.sort((a, b) => b.createdAt - a.createdAt)
    };
  }

  function getTheme() {
    return window.localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  }

  function setTheme(theme) {
    window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  window.SkillSwapStorage = {
    STORAGE_KEYS,
    SKILL_CATEGORIES,
    DEMO_PASSWORD_STUDENT,
    DEMO_PASSWORD_ADMIN,
    categorizeSkill,
    getCategoryInfo,
    hashPassword,
    verifyPassword,
    generateId,
    ensureSeeded,
    getUsers,
    getStudents,
    saveUsers,
    getUserById,
    getUserByEmail,
    updateUser,
    deleteUser,
    getSession,
    setSession,
    getCurrentUser,
    getRequests,
    saveRequests,
    getReviews,
    saveReviews,
    getNotifications,
    saveNotifications,
    getActivities,
    saveActivities,
    addActivity,
    getUserRatingStats,
    getTheme,
    setTheme
  };
})(window);
