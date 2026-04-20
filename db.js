// ══════════════════════════════════════════════
//  LEARNFLOW — MOCK BACKEND / DATABASE ENGINE
//  All data stored in localStorage
// ══════════════════════════════════════════════

const DB = {
  // ── INIT ──
  init() {
    if (!localStorage.getItem('lf_courses')) this._seedCourses();
    if (!localStorage.getItem('lf_users')) this._seedUsers();
  },

  // ── GETTERS ──
  getUsers() { return JSON.parse(localStorage.getItem('lf_users') || '[]'); },
  getCourses() { return JSON.parse(localStorage.getItem('lf_courses') || '[]'); },
  getEnrollments() { return JSON.parse(localStorage.getItem('lf_enrollments') || '[]'); },
  getProgress() { return JSON.parse(localStorage.getItem('lf_progress') || '[]'); },
  getCurrentUser() {
    const id = sessionStorage.getItem('lf_current_user');
    if (!id) return null;
    return this.getUsers().find(u => u.id === id) || null;
  },

  // ── AUTH ──
  register(name, email, password) {
    const users = this.getUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'Email already registered. Please sign in.' };
    }
    const user = {
      id: 'u_' + Date.now(),
      name, email: email.toLowerCase(),
      password: btoa(password), // base64 (demo only — not real security)
      plan: 'free',
      avatar: name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2),
      joined: new Date().toISOString(),
      streak: 0,
      totalHours: 0,
      completedCourses: 0,
    };
    users.push(user);
    localStorage.setItem('lf_users', JSON.stringify(users));
    sessionStorage.setItem('lf_current_user', user.id);
    return { ok: true, user };
  },

  login(email, password) {
    const users = this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return { ok: false, error: 'No account found with this email.' };
    if (atob(user.password) !== password) return { ok: false, error: 'Incorrect password. Please try again.' };
    sessionStorage.setItem('lf_current_user', user.id);
    return { ok: true, user };
  },

  logout() { sessionStorage.removeItem('lf_current_user'); },

  updateUser(updates) {
    const users = this.getUsers();
    const user = this.getCurrentUser();
    if (!user) return { ok: false };
    const idx = users.findIndex(u => u.id === user.id);
    users[idx] = { ...users[idx], ...updates };
    localStorage.setItem('lf_users', JSON.stringify(users));
    return { ok: true, user: users[idx] };
  },

  // ── COURSES ──
  getCourse(id) { return this.getCourses().find(c => c.id === id); },

  // ── ENROLLMENTS ──
  enroll(courseId) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Not authenticated' };
    const enrollments = this.getEnrollments();
    if (enrollments.find(e => e.userId === user.id && e.courseId === courseId)) {
      return { ok: false, error: 'Already enrolled' };
    }
    const enrollment = {
      id: 'enr_' + Date.now(),
      userId: user.id,
      courseId,
      enrolledAt: new Date().toISOString(),
      completedLessons: [],
      lastAccessed: new Date().toISOString(),
    };
    enrollments.push(enrollment);
    localStorage.setItem('lf_enrollments', JSON.stringify(enrollments));
    return { ok: true, enrollment };
  },

  getUserEnrollments(userId) {
    const uid = userId || this.getCurrentUser()?.id;
    return this.getEnrollments().filter(e => e.userId === uid);
  },

  isEnrolled(courseId) {
    const user = this.getCurrentUser();
    if (!user) return false;
    return this.getEnrollments().some(e => e.userId === user.id && e.courseId === courseId);
  },

  completeLesson(courseId, lessonId) {
    const user = this.getCurrentUser();
    if (!user) return;
    const enrollments = this.getEnrollments();
    const enr = enrollments.find(e => e.userId === user.id && e.courseId === courseId);
    if (!enr) return;
    if (!enr.completedLessons.includes(lessonId)) {
      enr.completedLessons.push(lessonId);
      enr.lastAccessed = new Date().toISOString();
    }
    localStorage.setItem('lf_enrollments', JSON.stringify(enrollments));
  },

  getCourseProgress(courseId) {
    const user = this.getCurrentUser();
    if (!user) return 0;
    const enr = this.getEnrollments().find(e => e.userId === user.id && e.courseId === courseId);
    if (!enr) return 0;
    const course = this.getCourse(courseId);
    if (!course) return 0;
    const totalLessons = course.curriculum.reduce((a, s) => a + s.lessons.length, 0);
    if (totalLessons === 0) return 0;
    return Math.round((enr.completedLessons.length / totalLessons) * 100);
  },

  // ── PAYMENTS (MOCK) ──
  processPayment(amount, cardData, plan) {
    return new Promise((resolve) => {
      // Simulate API latency
      setTimeout(() => {
        // Mock: decline if card starts with 0000
        if (cardData.number.startsWith('0000')) {
          resolve({ ok: false, error: 'Card declined. Please use a different card.' });
        } else {
          // Update user plan
          this.updateUser({ plan });
          resolve({ ok: true, reference: 'LF_' + Date.now(), amount });
        }
      }, 2200);
    });
  },

  // ── SEED DATA ──
  _seedUsers() {
    const users = [
      {
        id: 'u_demo',
        name: 'Demo Student',
        email: 'demo@learnflow.ng',
        password: btoa('demo1234'),
        plan: 'pro',
        avatar: 'DS',
        joined: '2024-09-01T00:00:00.000Z',
        streak: 14,
        totalHours: 48,
        completedCourses: 3,
      }
    ];
    localStorage.setItem('lf_users', JSON.stringify(users));
    // Give demo user some enrollments
    const enrollments = [
      { id: 'enr_1', userId: 'u_demo', courseId: 'c1', enrolledAt: '2024-09-10T00:00:00.000Z', completedLessons: ['c1_s1_l1','c1_s1_l2','c1_s1_l3','c1_s2_l1','c1_s2_l2'], lastAccessed: new Date().toISOString() },
      { id: 'enr_2', userId: 'u_demo', courseId: 'c2', enrolledAt: '2024-10-01T00:00:00.000Z', completedLessons: ['c2_s1_l1','c2_s1_l2'], lastAccessed: new Date().toISOString() },
      { id: 'enr_3', userId: 'u_demo', courseId: 'c3', enrolledAt: '2024-11-05T00:00:00.000Z', completedLessons: [], lastAccessed: new Date().toISOString() },
    ];
    localStorage.setItem('lf_enrollments', JSON.stringify(enrollments));
  },

  _seedCourses() {
    const courses = [
      {
        id: 'c1',
        title: 'Full-Stack Web Dev Bootcamp',
        category: 'Web Development',
        instructor: 'Chukwudi Eze',
        instructorAvatar: 'CE',
        price: 18000,
        oldPrice: 45000,
        rating: 4.9,
        students: 12430,
        duration: '42 hrs',
        level: 'Beginner',
        badge: 'Bestseller',
        badgeColor: 'orange',
        emoji: '💻',
        color: 'linear-gradient(135deg,#1a0a2e,#2d1657)',
        description: 'Go from zero to full-stack developer. Master HTML, CSS, JavaScript, React, Node.js, and MongoDB with real-world projects and portfolio-ready builds.',
        whatYoullLearn: ['Build real full-stack web applications','Master HTML, CSS & JavaScript','Learn React and Node.js','Work with databases (MongoDB & SQL)','Deploy apps to production','Build a professional portfolio'],
        curriculum: [
          { title: 'Module 1: Foundations', lessons: [
            { id: 'c1_s1_l1', title: 'Welcome & Course Overview', duration: '5:30', type: 'video' },
            { id: 'c1_s1_l2', title: 'Setting Up Your Dev Environment', duration: '12:45', type: 'video' },
            { id: 'c1_s1_l3', title: 'HTML Fundamentals', duration: '28:10', type: 'video' },
            { id: 'c1_s1_l4', title: 'CSS Layouts & Flexbox', duration: '35:20', type: 'video' },
            { id: 'c1_s1_l5', title: 'Project: Build a Landing Page', duration: '22:00', type: 'project' },
          ]},
          { title: 'Module 2: JavaScript Deep Dive', lessons: [
            { id: 'c1_s2_l1', title: 'JavaScript Variables & Functions', duration: '31:15', type: 'video' },
            { id: 'c1_s2_l2', title: 'DOM Manipulation', duration: '26:40', type: 'video' },
            { id: 'c1_s2_l3', title: 'Async JavaScript & Promises', duration: '38:55', type: 'video' },
            { id: 'c1_s2_l4', title: 'Fetch API & REST', duration: '29:30', type: 'video' },
            { id: 'c1_s2_l5', title: 'Quiz: JavaScript Fundamentals', duration: '15 questions', type: 'quiz' },
          ]},
          { title: 'Module 3: React & Frontend Frameworks', lessons: [
            { id: 'c1_s3_l1', title: 'React Introduction & JSX', duration: '24:10', type: 'video' },
            { id: 'c1_s3_l2', title: 'Components & Props', duration: '32:45', type: 'video' },
            { id: 'c1_s3_l3', title: 'State & Hooks', duration: '40:20', type: 'video' },
            { id: 'c1_s3_l4', title: 'Project: React Dashboard', duration: '55:00', type: 'project' },
          ]},
        ],
      },
      {
        id: 'c2',
        title: 'UI/UX Design Masterclass',
        category: 'UI/UX Design',
        instructor: 'Amaka Obi',
        instructorAvatar: 'AO',
        price: 15000,
        oldPrice: 38000,
        rating: 4.8,
        students: 8210,
        duration: '28 hrs',
        level: 'Intermediate',
        badge: 'New',
        badgeColor: 'yellow',
        emoji: '🎨',
        color: 'linear-gradient(135deg,#1a1508,#2d2200)',
        description: 'Master Figma, user research, prototyping and design systems. Build a portfolio of 5 real-world UI/UX case studies.',
        whatYoullLearn: ['Master Figma from scratch','Conduct real user research','Create interactive prototypes','Build complete design systems','Design mobile & web interfaces','Build a portfolio of 5 case studies'],
        curriculum: [
          { title: 'Module 1: Design Foundations', lessons: [
            { id: 'c2_s1_l1', title: 'What is UI/UX Design?', duration: '8:20', type: 'video' },
            { id: 'c2_s1_l2', title: 'Figma Setup & Interface', duration: '18:45', type: 'video' },
            { id: 'c2_s1_l3', title: 'Design Principles & Typography', duration: '24:10', type: 'video' },
            { id: 'c2_s1_l4', title: 'Colour Theory for Designers', duration: '20:30', type: 'video' },
          ]},
          { title: 'Module 2: User Research', lessons: [
            { id: 'c2_s2_l1', title: 'User Interviews & Surveys', duration: '22:15', type: 'video' },
            { id: 'c2_s2_l2', title: 'Building User Personas', duration: '16:40', type: 'video' },
            { id: 'c2_s2_l3', title: 'User Journey Mapping', duration: '19:55', type: 'video' },
          ]},
        ],
      },
      {
        id: 'c3',
        title: 'Data Science with Python',
        category: 'Data Science',
        instructor: 'Tunde Kola',
        instructorAvatar: 'TK',
        price: 22000,
        oldPrice: 52000,
        rating: 4.9,
        students: 9870,
        duration: '36 hrs',
        level: 'Intermediate',
        badge: 'Hot',
        badgeColor: 'pink',
        emoji: '📊',
        color: 'linear-gradient(135deg,#0a1a10,#102818)',
        description: 'Learn data analysis, visualisation, machine learning, and AI with Python. Work on real datasets from Nigerian companies.',
        whatYoullLearn: ['Python for data analysis','Pandas, NumPy & Matplotlib','Machine learning with Scikit-learn','Build predictive models','SQL & database querying','Real-world data projects'],
        curriculum: [
          { title: 'Module 1: Python Foundations', lessons: [
            { id: 'c3_s1_l1', title: 'Python Basics for Data Science', duration: '26:30', type: 'video' },
            { id: 'c3_s1_l2', title: 'Working with Pandas DataFrames', duration: '34:15', type: 'video' },
            { id: 'c3_s1_l3', title: 'Data Cleaning & Preprocessing', duration: '28:45', type: 'video' },
          ]},
        ],
      },
      {
        id: 'c4',
        title: 'AI & Machine Learning A–Z',
        category: 'Artificial Intelligence',
        instructor: 'Ngozi Fashola',
        instructorAvatar: 'NF',
        price: 25000,
        oldPrice: 60000,
        rating: 4.9,
        students: 6540,
        duration: '48 hrs',
        level: 'Advanced',
        badge: 'New',
        badgeColor: 'yellow',
        emoji: '🤖',
        color: 'linear-gradient(135deg,#1a0a10,#2d0e18)',
        description: 'The most comprehensive AI & ML course. From neural networks to large language models, build AI-powered apps that solve real problems.',
        whatYoullLearn: ['Machine learning fundamentals','Deep learning & neural networks','Natural Language Processing','Computer Vision with OpenCV','Build & deploy AI models','Work with OpenAI APIs'],
        curriculum: [
          { title: 'Module 1: ML Foundations', lessons: [
            { id: 'c4_s1_l1', title: 'What is Machine Learning?', duration: '12:30', type: 'video' },
            { id: 'c4_s1_l2', title: 'Supervised vs Unsupervised Learning', duration: '22:15', type: 'video' },
            { id: 'c4_s1_l3', title: 'Your First ML Model', duration: '38:00', type: 'video' },
          ]},
        ],
      },
      {
        id: 'c5',
        title: 'Digital Marketing Bootcamp',
        category: 'Marketing',
        instructor: 'Bimpe Adeyemi',
        instructorAvatar: 'BA',
        price: 12000,
        oldPrice: 28000,
        rating: 4.7,
        students: 14200,
        duration: '22 hrs',
        level: 'Beginner',
        badge: 'Bestseller',
        badgeColor: 'orange',
        emoji: '📱',
        color: 'linear-gradient(135deg,#1a0816,#2d0e24)',
        description: 'Master social media marketing, SEO, email marketing, and paid ads. Grow any business online from scratch.',
        whatYoullLearn: ['Social media marketing strategy','SEO & content marketing','Google & Facebook ads','Email marketing automation','Analytics & reporting','Build a personal brand'],
        curriculum: [
          { title: 'Module 1: Digital Marketing Foundations', lessons: [
            { id: 'c5_s1_l1', title: 'The Digital Marketing Landscape', duration: '14:20', type: 'video' },
            { id: 'c5_s1_l2', title: 'Building Your Marketing Strategy', duration: '26:45', type: 'video' },
          ]},
        ],
      },
      {
        id: 'c6',
        title: 'Product Management Essentials',
        category: 'Product Management',
        instructor: 'Emeka Okafor',
        instructorAvatar: 'EO',
        price: 20000,
        oldPrice: 48000,
        rating: 4.8,
        students: 4320,
        duration: '30 hrs',
        level: 'Intermediate',
        badge: 'New',
        badgeColor: 'yellow',
        emoji: '🚀',
        color: 'linear-gradient(135deg,#0a1220,#101e36)',
        description: 'Go from developer or designer to product manager. Learn product strategy, user stories, roadmaps, and stakeholder management.',
        whatYoullLearn: ['Product strategy & vision','Writing user stories & PRDs','Building product roadmaps','Agile & Scrum methodologies','Stakeholder management','Metrics & KPIs'],
        curriculum: [
          { title: 'Module 1: PM Fundamentals', lessons: [
            { id: 'c6_s1_l1', title: 'What Does a Product Manager Do?', duration: '16:30', type: 'video' },
            { id: 'c6_s1_l2', title: 'Product Discovery & Research', duration: '24:15', type: 'video' },
          ]},
        ],
      },
    ];
    localStorage.setItem('lf_courses', JSON.stringify(courses));
  },
};

// ── AUTH GUARD ──
function requireAuth(redirectTo = 'login.html') {
  DB.init();
  const user = DB.getCurrentUser();
  if (!user) {
    window.location.href = redirectTo;
    return null;
  }
  return user;
}

function requireGuest(redirectTo = 'dashboard.html') {
  DB.init();
  const user = DB.getCurrentUser();
  if (user) { window.location.href = redirectTo; return null; }
  return true;
}

// ── TOAST SYSTEM ──
function showToast(message, type = 'info', duration = 3500) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  const icons = { success: '✅', error: '❌', info: '💡', warning: '⚠️' };
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'💡'}</span><span>${message}</span>`;
  setTimeout(() => toast.classList.add('show'), 10);
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ── FORMAT HELPERS ──
function formatPrice(n) { return '₦' + n.toLocaleString('en-NG'); }
function formatDate(iso) { return new Date(iso).toLocaleDateString('en-NG', { day:'numeric', month:'short', year:'numeric' }); }
function timeSince(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s/60) + 'm ago';
  if (s < 86400) return Math.floor(s/3600) + 'h ago';
  return Math.floor(s/86400) + 'd ago';
}
function initials(name) { return name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2); }
