/* ==========================================================================
   BayuGo-Konsulta — Health Center Workspace
   Plain JavaScript, no build step.
   ========================================================================== */

(() => {
  'use strict';

  const AUTH_KEY = 'bayugo-workspace-auth';
  const ROLE_KEY = 'bayugo-workspace-role';
  const ACCOUNT_KEY = 'bayugo-workspace-email';
  const DEMO_PASSWORD = 'bayugo2026';

  function readSession(key) {
    try { return window.sessionStorage.getItem(key); } catch (error) { return null; }
  }

  function writeSession(key, value) {
    try {
      if (value === null) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, value);
    } catch (error) {
      /* Session storage is optional for the demo. */
    }
  }

  /* ------------------------------------------------------------------------
     Reference data
     ------------------------------------------------------------------------ */

  const USERS = {
    admin: {
      name: 'Maria Santos',
      firstName: 'Maria',
      role: 'Admin',
      email: 'maria.santos@bayugo.ph',
      initials: 'MS',
      context: 'DAILY OPERATIONS',
      contextLabel: 'Daily operations',
      org: 'Bayugo Health Center'
    },
    superadmin: {
      name: 'Dr. Elena Cruz',
      firstName: 'Elena',
      role: 'Superadmin',
      email: 'elena.cruz@bayugo.ph',
      initials: 'EC',
      context: 'CENTER MANAGEMENT',
      contextLabel: 'Center management',
      org: 'Bayugo Health Center'
    }
  };

  const VIEWS = {
    data: 'Data',
    stocks: 'Stocks',
    'patient-log': 'Patient log'
  };

  /* ------------------------------------------------------------------------
     Staff accounts — one fixed role per account
     ------------------------------------------------------------------------ */

  const STAFF_ACCOUNTS = {
    [USERS.admin.email]: {
      email: USERS.admin.email,
      role: 'admin',
      password: DEMO_PASSWORD
    },
    [USERS.superadmin.email]: {
      email: USERS.superadmin.email,
      role: 'superadmin',
      password: DEMO_PASSWORD
    }
  };

  function findStaffAccount(email) {
    const key = String(email || '').trim().toLowerCase();
    return STAFF_ACCOUNTS[key] || null;
  }

  function sessionAccount() {
    if (readSession(AUTH_KEY) !== 'true') return null;
    return findStaffAccount(readSession(ACCOUNT_KEY));
  }

  function sessionRole() {
    const account = sessionAccount();
    return account ? account.role : null;
  }

  function restrictedNotice(attemptedRole, accountRole) {
    if (attemptedRole === 'superadmin' && accountRole === 'admin') {
      return 'Superadmin is restricted to superadmin accounts.';
    }
    if (attemptedRole === 'admin' && accountRole === 'superadmin') {
      return 'Admin workspace is restricted to admin accounts.';
    }
    return 'That workspace is not available for this account.';
  }

  const ACTIVE_ADMINS = [
    { name: 'Maria Santos', role: 'Front desk' },
    { name: 'Paolo Reyes', role: 'Pharmacy' },
    { name: 'Liza Garcia', role: 'Records' }
  ];

  const MEDICINES = [
    { id: 'paracetamol', name: 'Paracetamol', strength: '500 mg', form: 'Tablet', quantity: 1240, unit: 'tablets', min: 200, expiry: 'Dec 2027' },
    { id: 'amoxicillin', name: 'Amoxicillin', strength: '500 mg', form: 'Capsule', quantity: 84, unit: 'capsules', min: 100, expiry: 'Aug 2027' },
    { id: 'cetirizine', name: 'Cetirizine', strength: '10 mg', form: 'Tablet', quantity: 48, unit: 'tablets', min: 100, expiry: 'Oct 2027' },
    { id: 'losartan', name: 'Losartan', strength: '50 mg', form: 'Tablet', quantity: 60, unit: 'tablets', min: 100, expiry: 'Sep 2027' },
    { id: 'amlodipine', name: 'Amlodipine', strength: '5 mg', form: 'Tablet', quantity: 620, unit: 'tablets', min: 150, expiry: 'Jan 2028' },
    { id: 'metformin', name: 'Metformin', strength: '500 mg', form: 'Tablet', quantity: 850, unit: 'tablets', min: 200, expiry: 'Nov 2027' },
    { id: 'ascorbic-acid', name: 'Ascorbic acid', strength: '500 mg', form: 'Tablet', quantity: 960, unit: 'tablets', min: 150, expiry: 'Feb 2028' },
    { id: 'ferrous-sulfate', name: 'Ferrous sulfate', strength: '325 mg', form: 'Tablet', quantity: 420, unit: 'tablets', min: 100, expiry: 'Jul 2027' },
    { id: 'oral-rehydration-salts', name: 'Oral rehydration salts', strength: '20.5 g', form: 'Sachet', quantity: 180, unit: 'sachets', min: 50, expiry: 'Dec 2027' },
    { id: 'salbutamol', name: 'Salbutamol', strength: '2 mg / 5 mL', form: 'Syrup', quantity: 72, unit: 'bottles', min: 30, expiry: 'Jun 2027' },
    { id: 'carbocisteine', name: 'Carbocisteine', strength: '500 mg', form: 'Capsule', quantity: 310, unit: 'capsules', min: 100, expiry: 'Oct 2027' },
    { id: 'mefenamic-acid', name: 'Mefenamic acid', strength: '500 mg', form: 'Capsule', quantity: 540, unit: 'capsules', min: 100, expiry: 'Nov 2027' }
  ];

  const PATIENT_NAMES = [
    'Ana Reyes', 'Jose Dela Cruz', 'Carla Mendoza', 'Miguel Torres', 'Rosa Villanueva', 'Luis Ramos',
    'Elena Bautista', 'Mark Anthony Cruz', 'Sofia Garcia', 'Daniel Lim', 'Patricia Navarro', 'Ramon Aquino',
    'Liza Fernandez', 'Gabriel Santos', 'Maricel Domingo', 'Benigno Castro', 'Angelica Perez', 'Ricardo Flores',
    'Teresa Ramos', 'Jerome Valdez', 'Melissa Ocampo', 'Antonio Salazar', 'Kristine Villar', 'Paulo Gutierrez',
    'Jocelyn Mercado', 'Alfredo Pascual', 'Rowena Cabrera', 'Emmanuel Dizon', 'Grace Villareal', 'Christopher Manalo',
    'Alma Soriano', 'Federico Roque', 'Michelle Del Rosario', 'Arnold Evangelista', 'Cynthia Marquez', 'Roberto Bernardo',
    'Editha Fuentes', 'Nelson Hidalgo', 'Lorna Abad', 'Ernesto Panganiban', 'Divina Lagman', 'Francisco Cordero',
    'Hazel Rivera', 'Isagani Toledo', 'Jenny Lyn Mateo', 'Kevin Alcantara', 'Lourdes Simon', 'Mario Espinosa'
  ];

  const AGES = [
    32, 58, 26, 45, 64, 39, 41, 29, 35, 52, 47, 61, 33, 24, 56, 70, 43, 37,
    49, 27, 31, 68, 22, 46, 54, 59, 30, 42, 25, 36, 63, 51, 28, 44, 72, 40,
    34, 55, 20, 66, 38, 48, 23, 57, 45, 31, 69, 53
  ];

  const SERVICES = [
    'General consultation', 'Follow-up care', 'General consultation', 'Blood pressure check',
    'Follow-up care', 'General consultation', 'Vaccination', 'Prenatal check-up',
    'Dental care', 'General consultation', 'Follow-up care', 'Blood pressure check'
  ];

  const STATUS_PLAN = [
    'Waiting', 'In consultation', 'Completed', 'Completed', 'Completed', 'Completed',
    ...Array(8).fill('Waiting'),
    ...Array(2).fill('In consultation'),
    ...Array(32).fill('Completed')
  ];

  const CHECKIN_OFFSETS = [0, 7, 21, 30, 38, 50];

  const WEEK_DATA = [
    { day: 'Mon 16', checked: 33, completed: 29 },
    { day: 'Tue 17', checked: 42, completed: 34 },
    { day: 'Wed 18', checked: 38, completed: 31 },
    { day: 'Thu 19', checked: 46, completed: 40 },
    { day: 'Fri 20', checked: 51, completed: 46 },
    { day: 'Sat 21', checked: 40, completed: 35 },
    { day: 'Sun 22', checked: 48, completed: 36 }
  ];

  const CARE_BY_SERVICE = [
    { name: 'General consultation', count: 166, percent: 56 },
    { name: 'Follow-up care', count: 84, percent: 28 },
    { name: 'Blood pressure check', count: 48, percent: 16 }
  ];

  const TEAM_ACTIVITY = [
    { time: '09:42 AM', name: 'Maria Santos', action: 'Checked in patient BK-2026-0148' },
    { time: '09:36 AM', name: 'Paolo Reyes', action: 'Updated Paracetamol stock · +100 tablets' },
    { time: '09:31 AM', name: 'Liza Garcia', action: 'Completed visit BK-2026-0146' }
  ];

  const RECORDERS = ['Maria Santos', 'Liza Garcia', 'Paolo Reyes'];

  /* ------------------------------------------------------------------------
     Patient records
     ------------------------------------------------------------------------ */

  function formatTime(totalMinutes) {
    const hours24 = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    const suffix = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12;
    return `${String(hours12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
  }

  function buildPatients() {
    const start = 9 * 60 + 42;
    const patients = [];

    for (let index = 0; index < 48; index += 1) {
      const offset = index < CHECKIN_OFFSETS.length
        ? CHECKIN_OFFSETS[index]
        : CHECKIN_OFFSETS[CHECKIN_OFFSETS.length - 1] + (index - CHECKIN_OFFSETS.length + 1) * 7;
      const minutes = start - offset;
      const service = index < 6 ? SERVICES[index] : SERVICES[index % SERVICES.length];
      const status = STATUS_PLAN[index] || 'Completed';

      patients.push({
        id: `BK-2026-${String(148 - index).padStart(4, '0')}`,
        name: PATIENT_NAMES[index],
        age: AGES[index],
        sex: index % 2 === 0 ? 'Female' : 'Male',
        service,
        status,
        minutes,
        checkin: formatTime(minutes),
        recordedBy: RECORDERS[index % RECORDERS.length],
        day: 'today'
      });
    }

    return patients;
  }

  const INITIAL_PATIENTS = buildPatients();

  const INITIAL_NOTIFICATIONS = [
    {
      id: 'stock',
      title: 'Low-stock medicines need attention',
      body: 'Amoxicillin, Cetirizine and Losartan are below minimum stock.',
      time: '8m ago',
      unread: true,
      role: 'admin',
      view: 'stocks'
    },
    {
      id: 'checkin',
      title: 'New check-in at the front desk',
      body: 'Ana Reyes checked in for a general consultation.',
      time: '12m ago',
      unread: true,
      role: 'admin',
      view: 'patient-log'
    },
    {
      id: 'summary',
      title: 'Daily operations summary is ready',
      body: '48 patients checked in today, with 36 visits completed.',
      time: '1h ago',
      unread: false,
      role: 'admin',
      view: 'data'
    }
  ];

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */

  const activeAccount = sessionAccount();

  const state = {
    authenticated: Boolean(activeAccount),
    accountEmail: activeAccount ? activeAccount.email : '',
    loginRole: activeAccount
      ? activeAccount.role
      : (readSession(ROLE_KEY) === 'superadmin' ? 'superadmin' : 'admin'),
    pendingRoute: null,
    role: activeAccount ? activeAccount.role : 'admin',
    view: 'data',
    historyTab: 'all',
    stockSearch: '',
    stockType: 'all',
    stockStatus: 'all',
    patientSearch: '',
    patientService: 'all',
    patientDate: 'today',
    patientStatus: 'all',
    patientSort: 'newest',
    patientPage: 1,
    patients: INITIAL_PATIENTS.map((patient) => ({ ...patient })),
    medicines: MEDICINES.map((medicine) => ({ ...medicine })),
    notifications: INITIAL_NOTIFICATIONS.map((notification) => ({ ...notification })),
    snapshotByRole: {
      admin: '22 Nov 2026',
      superadmin: '16–22 Nov 2026'
    },
    preferences: {
      lowStock: true,
      checkIns: true,
      weekly: true
    }
  };

  /* ------------------------------------------------------------------------
     DOM helpers
     ------------------------------------------------------------------------ */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const app = $('#adminApp');
  const viewRoot = $('#viewRoot');
  const sidebar = $('#sidebar');
  const sidebarScrim = $('#sidebarScrim');
  const dialog = $('#appDialog');
  const dialogContent = $('#dialogContent');
  const toast = $('#toast');

  const icon = (name, className = '') => `<svg class="icon ${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function plural(value, singular, pluralForm = `${singular}s`) {
    return Number(value) === 1 ? singular : pluralForm;
  }

  /* Show / hide password toggles */
  function enhancePasswordInput(input) {
    if (!input || input.dataset.pwReady === 'true') return;
    input.dataset.pwReady = 'true';

    const wrap = document.createElement('span');
    wrap.className = 'pw-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pw-toggle';
    button.dataset.pwToggle = '';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Show password');
    button.innerHTML = icon('eye');
    wrap.appendChild(button);
  }

  function enhancePasswordFields(root = document) {
    root.querySelectorAll('input[type="password"]').forEach(enhancePasswordInput);
  }

  function togglePasswordVisibility(button) {
    const input = button.parentElement.querySelector('input');
    if (!input) return;
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(reveal));
    button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    button.innerHTML = icon(reveal ? 'eye-off' : 'eye');
  }

  /* ------------------------------------------------------------------------
     Stock helpers
     ------------------------------------------------------------------------ */

  function stockStatus(medicine) {
    if (medicine.quantity <= 0) return 'Out of stock';
    if (medicine.quantity < medicine.min) return 'Low stock';
    return 'In stock';
  }

  function stockBadgeClass(status) {
    if (status === 'Low stock') return 'badge--low';
    if (status === 'Out of stock') return 'badge--out';
    return 'badge--in-stock';
  }

  function stockCounts(medicines = state.medicines) {
    return medicines.reduce((counts, medicine) => {
      const status = stockStatus(medicine);
      if (status === 'Low stock') counts.low += 1;
      if (status === 'Out of stock') counts.out += 1;
      if (status === 'In stock') counts.healthy += 1;
      counts.all += 1;
      return counts;
    }, { all: 0, healthy: 0, low: 0, out: 0 });
  }

  function filteredMedicines() {
    const search = state.stockSearch.trim().toLowerCase();
    return state.medicines.filter((medicine) => {
      const status = stockStatus(medicine);
      const matchesSearch = !search
        || `${medicine.name} ${medicine.strength} ${medicine.form}`.toLowerCase().includes(search);
      const matchesType = state.stockType === 'all' || medicine.form === state.stockType;
      const matchesStatus = state.stockStatus === 'all'
        || (state.stockStatus === 'in' && status === 'In stock')
        || (state.stockStatus === 'low' && status === 'Low stock')
        || (state.stockStatus === 'out' && status === 'Out of stock');
      return matchesSearch && matchesType && matchesStatus;
    });
  }

  /* ------------------------------------------------------------------------
     Patient helpers
     ------------------------------------------------------------------------ */

  function patientStatusClass(status) {
    if (status === 'Waiting') return 'badge--waiting';
    if (status === 'In consultation') return 'badge--consult';
    return 'badge--completed';
  }

  function patientCounts(patients) {
    return patients.reduce((counts, patient) => {
      counts.all += 1;
      if (patient.status === 'Waiting') counts.waiting += 1;
      if (patient.status === 'In consultation') counts.consult += 1;
      if (patient.status === 'Completed') counts.completed += 1;
      return counts;
    }, { all: 0, waiting: 0, consult: 0, completed: 0 });
  }

  function patientBaseFiltered() {
    const search = state.patientSearch.trim().toLowerCase();
    return state.patients.filter((patient) => {
      const matchesSearch = !search
        || `${patient.name} ${patient.id}`.toLowerCase().includes(search);
      const matchesService = state.patientService === 'all' || patient.service === state.patientService;
      const matchesDate = state.patientDate === 'today'
        || state.patientDate === 'week'
        || (state.patientDate === 'yesterday' && patient.day === 'yesterday');
      return matchesSearch && matchesService && matchesDate;
    });
  }

  function filteredPatients() {
    const base = patientBaseFiltered();
    const filtered = base.filter((patient) => {
      if (state.patientStatus === 'all') return true;
      if (state.patientStatus === 'waiting') return patient.status === 'Waiting';
      if (state.patientStatus === 'consult') return patient.status === 'In consultation';
      return patient.status === 'Completed';
    });

    return filtered.sort((a, b) => (
      state.patientSort === 'newest' ? b.minutes - a.minutes : a.minutes - b.minutes
    ));
  }

  /* ------------------------------------------------------------------------
     Routing
     ------------------------------------------------------------------------ */

  function readRoute() {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);

    if (parts[0] === 'login') {
      state.screen = 'login';
      return;
    }

    state.screen = 'app';

    if (parts[0] === 'admin' || parts[0] === 'superadmin') {
      state.role = parts[0];
      state.view = VIEWS[parts[1]] ? parts[1] : 'data';
      return;
    }

    state.role = 'admin';
    state.view = VIEWS[parts[0]] ? parts[0] : 'data';
  }

  function normalizeRoute() {
    const base = `#${state.role}/${state.view}`;
    const expected = state.screen === 'login' ? '#login' : base;
    if (window.location.hash !== expected) {
      window.history.replaceState(null, '', expected);
    }
  }

  function setRoute(role, view) {
    const nextHash = `#${role}/${view}`;
    if (window.location.hash === nextHash) {
      render();
      return;
    }
    window.location.hash = nextHash;
  }

  /* Keep an authenticated account inside its assigned role. */
  function guardRoute() {
    if (state.screen !== 'app' || !state.authenticated) return false;

    const authorizedRole = sessionRole();
    if (!authorizedRole || state.role === authorizedRole) return false;

    const attemptedRole = state.role;
    const view = VIEWS[state.view] ? state.view : 'data';

    state.role = authorizedRole;
    state.view = view;
    window.history.replaceState(null, '', `#${authorizedRole}/${view}`);
    showToast(restrictedNotice(attemptedRole, authorizedRole));
    return true;
  }

  /* ------------------------------------------------------------------------
     Chrome rendering
     ------------------------------------------------------------------------ */

  function updateChrome() {
    const user = USERS[state.role];
    const isSuper = state.role === 'superadmin';

    document.body.dataset.role = state.role;
    document.title = `${VIEWS[state.view]} • BayuGo-Konsulta Workspace`;

    $('#orgRole').textContent = user.role;
    $('#orgIcon').innerHTML = icon('shield');
    $('#breadcrumbCurrent').textContent = VIEWS[state.view];

    $('#userName').textContent = user.name;
    $('#userRole').textContent = user.role;
    $('#userAvatar').textContent = user.initials;
    $('#userNameLarge').textContent = user.name;
    $('#userEmail').textContent = user.email;
    $('#userAvatarLarge').textContent = user.initials;

    $$('.brand, .nav-link').forEach((link) => {
      const view = link.dataset.routeLink || state.view;
      link.setAttribute('href', `#${state.role}/${view}`);
    });

    $$('.nav-link').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.routeLink === state.view);
      link.setAttribute('aria-current', link.dataset.routeLink === state.view ? 'page' : 'false');
    });

    const navIcons = { data: 'grid', stocks: 'box', 'patient-log': 'clipboard' };
    $$('[data-nav-icon]').forEach((holder) => {
      holder.innerHTML = icon(navIcons[holder.dataset.navIcon] || 'grid');
    });
    $$('[data-util-icon]').forEach((holder) => {
      holder.innerHTML = icon(holder.dataset.utilIcon === 'help' ? 'help' : 'settings');
    });

    $('#activeAdmins').hidden = !isSuper;
    $('#activeAdminsList').innerHTML = ACTIVE_ADMINS.map((admin) => `
      <li>
        <span class="admin-dot"></span>
        <span>
          <strong>${escapeHtml(admin.name)}</strong>
          <small>${escapeHtml(admin.role)}</small>
        </span>
      </li>
    `).join('');

    const dateLabels = {
      '22 Nov 2026': 'Sun, 22 Nov 2026',
      '21 Nov 2026': 'Sat, 21 Nov 2026',
      '16–22 Nov 2026': '16–22 Nov 2026'
    };
    const snapshotDate = state.snapshotByRole[state.role];
    $('#topbarDate').textContent = dateLabels[snapshotDate] || 'Sun, 22 Nov 2026';
    $$('[data-date-option]').forEach((button) => {
      const selected = button.dataset.dateOption === snapshotDate;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-checked', String(selected));
    });

    renderNotifications();
  }

  function renderNotifications() {
    const list = $('#notificationList');
    list.innerHTML = state.notifications.map((notification) => `
      <button class="notification-item ${notification.unread ? 'is-unread' : 'is-read'}" type="button" data-notification-id="${escapeHtml(notification.id)}">
        <span class="notification-item__dot"></span>
        <span>
          <strong>${escapeHtml(notification.title)}</strong>
          <p>${escapeHtml(notification.body)}</p>
          <small>${escapeHtml(notification.time)}</small>
        </span>
      </button>
    `).join('');

    const hasUnread = state.notifications.some((notification) => notification.unread);
    $('#notificationDot').hidden = !hasUnread;
    $('#markAllRead').disabled = !hasUnread;
    $('#markAllRead').style.opacity = hasUnread ? '1' : '.45';
  }

  function render() {
    if (!state.authenticated) {
      app.classList.add('is-auth');
      document.body.dataset.role = state.loginRole;
      document.title = 'Staff log in • BayuGo-Konsulta Workspace';
      viewRoot.innerHTML = renderLogin();
      enhancePasswordFields(viewRoot);
      return;
    }

    app.classList.remove('is-auth');
    updateChrome();
    renderView();
  }

  function renderLogin() {
    const demoUser = USERS[state.loginRole];

    return `
      <section class="staff-login" aria-labelledby="staffLoginTitle">
        <a class="staff-login__back" href="../index.html">${icon('chevron-left')} Back to resident app</a>

        <div class="staff-login__brand">
          <img src="../assets/logo.png" alt="BayuGo-Konsulta seal" width="52" height="52">
          <span>
            <strong>BayuGo-<em>Konsulta</em></strong>
            <small>Health Center Workspace</small>
          </span>
        </div>

        <div class="staff-login__card">
          <p class="eyebrow">Staff access</p>
          <h1 id="staffLoginTitle">Log in to your workspace</h1>
          <p class="staff-login__sub">Each staff account opens only its assigned workspace. Admin accounts cannot access Superadmin.</p>

          <div class="login-roles" role="tablist" aria-label="Workspace role">
            <button class="${state.loginRole === 'admin' ? 'is-active' : ''}" type="button" role="tab"
              aria-selected="${state.loginRole === 'admin'}" data-login-role="admin">
              ${icon('grid')} Admin
            </button>
            <button class="${state.loginRole === 'superadmin' ? 'is-active' : ''}" type="button" role="tab"
              aria-selected="${state.loginRole === 'superadmin'}" data-login-role="superadmin">
              ${icon('shield')} Superadmin
            </button>
          </div>

          <form class="staff-login__form" data-form="staff-login" novalidate>
            <label class="field">
              <span>Staff email</span>
              <input name="email" type="email" autocomplete="username" placeholder="name@bayugo.ph" required>
            </label>
            <label class="field">
              <span>Password</span>
              <input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
            </label>
            <p class="staff-login__error" data-error="staff-login" role="alert"></p>
            <button class="button button--primary button--full" type="submit">Log in to workspace</button>
          </form>

          <button class="button button--soft button--full staff-login__demo" type="button" data-demo-staff-login>
            ${icon('check-circle')} Use demo ${escapeHtml(demoUser.role)} account
          </button>

          <p class="staff-login__hint" data-login-hint>
            Demo ${escapeHtml(demoUser.role)} account: ${escapeHtml(demoUser.email)} · password ${DEMO_PASSWORD}
          </p>
        </div>

        <p class="staff-login__foot">Handled in line with the Data Privacy Act of 2012 (RA 10173).</p>
        <p class="staff-login__legal">
          <a href="../index.html#privacy-policy">Privacy Policy</a>
          <span aria-hidden="true">•</span>
          <a href="../index.html#terms">Terms of Service</a>
        </p>
      </section>
    `;
  }

  function completeStaffLogin(account) {
    const role = account.role;
    const pending = state.pendingRoute;
    const denied = Boolean(pending && pending.role !== role);

    state.authenticated = true;
    state.accountEmail = account.email;
    state.loginRole = role;
    state.role = role;
    state.pendingRoute = null;
    writeSession(AUTH_KEY, 'true');
    writeSession(ACCOUNT_KEY, account.email);
    writeSession(ROLE_KEY, role);

    const view = pending && VIEWS[pending.view] ? pending.view : 'data';
    setRoute(role, view);

    if (denied) {
      showToast(restrictedNotice(pending.role, role));
    } else {
      showToast(`Signed in to the ${USERS[role].role} workspace.`);
    }
  }

  function submitStaffLogin(form) {
    const email = form.email.value.trim();
    const password = form.password.value;
    const error = $('[data-error="staff-login"]', form);

    if (!email || !password) {
      if (error) error.textContent = 'Enter your staff email and password.';
      return;
    }

    const account = findStaffAccount(email);

    if (!account || account.password !== password) {
      if (error) error.textContent = 'Incorrect staff email or password. Try the demo account.';
      return;
    }

    if (account.role !== state.loginRole) {
      if (error) {
        error.textContent = `This account has ${USERS[account.role].role} access. Select the ${USERS[account.role].role} tab to continue.`;
      }
      return;
    }

    if (error) error.textContent = '';
    completeStaffLogin(account);
  }

  function renderView() {
    if (state.view === 'stocks') {
      viewRoot.innerHTML = renderStocks();
    } else if (state.view === 'patient-log') {
      viewRoot.innerHTML = renderPatientLog();
    } else {
      viewRoot.innerHTML = state.role === 'superadmin' ? renderSuperadminData() : renderAdminData();
    }
  }

  /* ------------------------------------------------------------------------
     Shared view markup
     ------------------------------------------------------------------------ */

  function snapshotLabel(date) {
    const labels = {
      '22 Nov 2026': 'Today · 22 Nov 2026',
      '21 Nov 2026': 'Yesterday · 21 Nov 2026',
      '16–22 Nov 2026': 'This week · 16–22 Nov 2026'
    };
    return labels[date] || date;
  }

  function pageHeading({ id, eyebrow, title, sub, actions = '' }) {
    return `
      <header class="page-heading">
        <div class="page-heading__copy">
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h1${id ? ` id="${escapeHtml(id)}"` : ''}>${escapeHtml(title)}</h1>
          <p class="page-heading__sub">${escapeHtml(sub)}</p>
        </div>
        ${actions ? `<div class="page-heading__actions">${actions}</div>` : ''}
      </header>
    `;
  }

  function metricCard({ label, value, note, primary = false }) {
    return `
      <article class="metric-card${primary ? ' metric-card--primary' : ''}">
        <p class="metric-card__label">${escapeHtml(label)}</p>
        <p class="metric-card__value">${escapeHtml(value)}</p>
        <p class="metric-card__note">${escapeHtml(note)}</p>
      </article>
    `;
  }

  function statusBadge(status) {
    return `<span class="badge ${patientStatusClass(status)}">${escapeHtml(status)}</span>`;
  }

  /* ------------------------------------------------------------------------
     Admin data
     ------------------------------------------------------------------------ */

  function renderAdminData() {
    const user = USERS.admin;
    const counts = patientCounts(state.patients);
    const historyPatients = state.patients
      .filter((patient) => state.historyTab === 'all' || patient.status === state.historyTab)
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 5);
    const lowStock = stockCounts().low;

    const rows = historyPatients.length
      ? historyPatients.map((patient) => `
          <tr>
            <td>
              <span class="patient-name">
                <strong>${escapeHtml(patient.name)}</strong>
                <small>${escapeHtml(patient.id)}</small>
              </span>
            </td>
            <td>${escapeHtml(patient.service)}</td>
            <td>${escapeHtml(patient.checkin)}</td>
            <td>${statusBadge(patient.status)}</td>
          </tr>
        `).join('')
      : `<tr><td class="patient-table__empty" colspan="4">No visits match this filter.</td></tr>`;

    return `
      <section aria-labelledby="adminDataTitle">
        ${pageHeading({
          id: 'adminDataTitle',
          eyebrow: user.context,
          title: `Good morning, ${user.firstName}.`,
          sub: 'Here’s what’s happening at your health center today.',
          actions: `<button class="snapshot-button" type="button" data-open-date>${escapeHtml(snapshotLabel(state.snapshotByRole.admin))} ${icon('chevron-down')}</button>`
        })}

        <div class="metrics-grid" aria-label="Daily operations summary">
          ${metricCard({ label: 'Checked in today', value: counts.all, note: '12 more than yesterday', primary: true })}
          ${metricCard({ label: 'Completed visits', value: counts.completed, note: '75% of today’s check-ins' })}
          ${metricCard({ label: 'Waiting for care', value: counts.waiting, note: '3 patients in consultation' })}
          ${metricCard({ label: 'Low-stock medicines', value: lowStock, note: 'Review inventory to replenish' })}
        </div>

        <div class="data-grid">
          <section class="card patient-history" aria-labelledby="patientHistoryTitle">
            <div class="card__header">
              <div>
                <h2 id="patientHistoryTitle">Today’s patient history</h2>
                <p>Recent check-ins and completed consultations</p>
              </div>
              <button class="view-link" type="button" data-go-view="patient-log">
                View patient log ${icon('arrow-right')}
              </button>
            </div>

            <div class="segmented-tabs" role="tablist" aria-label="Patient history filter">
              ${historyTab('all', 'All visits', counts.all)}
              ${historyTab('Waiting', 'Waiting', counts.waiting)}
              ${historyTab('In consultation', 'In consultation', counts.consult)}
              ${historyTab('Completed', 'Completed', counts.completed)}
            </div>

            <div class="table-wrap">
              <table class="patient-table">
                <colgroup>
                  <col class="col-patient">
                  <col class="col-service">
                  <col class="col-checkin">
                  <col class="col-status">
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Patient</th>
                    <th scope="col">Service</th>
                    <th scope="col">Check-in</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>

            <div class="patient-history__foot">
              <span>Showing ${historyPatients.length} most recent ${plural(historyPatients.length, 'visit')}</span>
              <span>Updated just now</span>
            </div>
          </section>

          <aside class="right-rail" aria-label="Today’s queue and reminders">
            <section class="card queue-card">
              <h2>A calmer queue. Better care.</h2>
              <p class="queue-card__label">Currently serving</p>
              <div class="queue-card__number-row">
                <span class="queue-card__number">A-036</span>
                <span class="badge badge--consult">In consultation</span>
              </div>
              <hr class="queue-card__rule">
              <p class="queue-card__next-label">Up next</p>
              <p class="queue-card__next">A-037 · Ana Reyes</p>
            </section>

            <section class="alert-card alert-card--soft">
              <h2>A little attention, a big difference.</h2>
              <p><strong>${lowStock} medicines</strong> are below minimum stock.</p>
              <button class="button button--secondary button--full" type="button" data-go-view="stocks">
                Review medicine stocks ${icon('arrow-right')}
              </button>
            </section>

            <section class="memo-card">
              <h2>Keep patient records up to date</h2>
              <p>Review each visit before marking it complete. Care starts with accurate information.</p>
            </section>
          </aside>
        </div>
      </section>
    `;
  }

  function historyTab(value, label, count) {
    return `
      <button type="button" role="tab" class="${state.historyTab === value ? 'is-active' : ''}"
        aria-selected="${state.historyTab === value}" data-history-tab="${escapeHtml(value)}">
        ${escapeHtml(label)}&nbsp; ${count}
      </button>
    `;
  }

  /* ------------------------------------------------------------------------
     Superadmin data
     ------------------------------------------------------------------------ */

  function renderSuperadminData() {
    const user = USERS.superadmin;
    const lowStock = stockCounts().low;
    const maxValue = 60;

    return `
      <section aria-labelledby="superadminDataTitle">
        ${pageHeading({
          id: 'superadminDataTitle',
          eyebrow: user.context,
          title: 'Your health center, at a glance.',
          sub: 'Monitor care delivery, stock levels, and your team.',
          actions: `<button class="snapshot-button" type="button" data-open-date>${escapeHtml(snapshotLabel(state.snapshotByRole.superadmin))} ${icon('chevron-down')}</button>`
        })}

        <div class="metrics-grid" aria-label="Weekly center summary">
          ${metricCard({ label: 'Checked in this week', value: 298, note: '7-day total · 16–22 Nov', primary: true })}
          ${metricCard({ label: 'Completed visits', value: 251, note: '84.2% completion rate' })}
          ${metricCard({ label: 'Checked in today', value: 48, note: '36 completed · 12 open visits' })}
          ${metricCard({ label: 'Low-stock medicines', value: lowStock, note: 'Out of 12 tracked medicines' })}
        </div>

        <div class="super-data-grid">
          <section class="card chart-card" aria-labelledby="careDeliveryTitle">
            <div class="card__header">
              <div>
                <h2 id="careDeliveryTitle">Care delivery this week</h2>
                <p>Daily check-ins and completed consultations</p>
              </div>
              <div class="chart-legend" aria-hidden="true">
                <span><i></i>Checked in</span>
                <span><i></i>Completed</span>
              </div>
            </div>

            <div class="week-chart" role="img" aria-label="Weekly check-ins and completed visits from Monday 16 to Sunday 22 November.">
              <div class="chart-y-axis" aria-hidden="true">
                <span>60</span><span>45</span><span>30</span><span>15</span><span>0</span>
              </div>
              <div class="chart-plot">
                <div class="chart-gridlines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                <div class="chart-bars">
                  ${WEEK_DATA.map((day) => `
                    <div class="chart-group" title="${escapeHtml(day.day)}: ${day.checked} checked in, ${day.completed} completed">
                      <span class="chart-bar" style="height:${Math.round((day.checked / maxValue) * 100)}%"></span>
                      <span class="chart-bar chart-bar--completed" style="height:${Math.round((day.completed / maxValue) * 100)}%"></span>
                      <span class="chart-group__label">${escapeHtml(day.day)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </section>

          <section class="card service-card" aria-labelledby="careByServiceTitle">
            <div class="card__header">
              <div>
                <h2 id="careByServiceTitle">Care by service</h2>
                <p class="service-card__meta">298 check-ins this week</p>
              </div>
            </div>
            <div class="service-breakdown">
              ${CARE_BY_SERVICE.map((service) => `
                <div class="service-row">
                  <div class="service-row__label">
                    <span>${escapeHtml(service.name)}</span>
                    <small>${service.count} · ${service.percent}%</small>
                  </div>
                  <div class="service-row__track">
                    <div class="service-row__fill" style="width:${service.percent}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </section>
        </div>

        <div class="super-bottom-grid">
          <section class="card activity-card" aria-labelledby="teamActivityTitle">
            <div class="card__header">
              <div>
                <h2 id="teamActivityTitle">Recent team activity</h2>
                <p>A clear trail of the work behind the care.</p>
              </div>
            </div>
            <div class="activity-list">
              ${TEAM_ACTIVITY.map((entry) => `
                <div class="activity-row">
                  <time>${escapeHtml(entry.time)}</time>
                  <strong>${escapeHtml(entry.name)}</strong>
                  <span>${escapeHtml(entry.action)}</span>
                </div>
              `).join('')}
            </div>
          </section>

          <section class="alert-card alert-card--soft">
            <h2>Inventory needs a look</h2>
            <p><strong>${lowStock} low-stock items</strong> · No items out of stock</p>
            <p>Amoxicillin, Cetirizine, and Losartan are below their minimum stock levels.</p>
            <button class="button button--secondary button--full" type="button" data-go-view="stocks">
              Review stock levels ${icon('arrow-right')}
            </button>
          </section>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Stocks
     ------------------------------------------------------------------------ */

  function renderStocks() {
    const user = USERS[state.role];
    const counts = stockCounts();
    const medicines = filteredMedicines();
    const forms = [...new Set(state.medicines.map((medicine) => medicine.form))].sort();
    const actionLabel = state.role === 'superadmin' ? 'Manage inventory' : 'Record stock';

    return `
      <section aria-labelledby="stocksTitle">
        ${pageHeading({
          id: 'stocksTitle',
          eyebrow: user.context,
          title: 'Medicine stocks',
          sub: state.role === 'superadmin'
            ? 'Oversee inventory, replenishment, and stock activity.'
            : 'Keep essential medicines available for every patient.',
          actions: `<button class="button button--primary" type="button" data-stock-action>${icon('plus')} ${actionLabel}</button>`
        })}

        <div class="card stock-summary" aria-label="Stock summary">
          <div class="stock-summary__item"><strong>${counts.all}</strong><span>Tracked medicines</span></div>
          <div class="stock-summary__item"><strong>${counts.healthy}</strong><span>Healthy stock</span></div>
          <div class="stock-summary__item stock-summary__item--low"><strong>${counts.low}</strong><span>Low stock</span></div>
          <div class="stock-summary__item"><strong>${counts.out}</strong><span>Out of stock</span></div>
        </div>

        <div class="toolbar stocks-toolbar" role="search">
          <label class="search-field">
            ${icon('search')}
            <input id="stockSearch" type="search" placeholder="Search medicine name or strength" autocomplete="off"
              value="${escapeHtml(state.stockSearch)}" data-stock-search aria-label="Search medicine name or strength">
          </label>
          <label class="select-wrap">
            <select data-stock-type aria-label="Filter by medicine type">
              <option value="all"${state.stockType === 'all' ? ' selected' : ''}>All types</option>
              ${forms.map((form) => `<option value="${escapeHtml(form)}"${state.stockType === form ? ' selected' : ''}>${escapeHtml(form)}</option>`).join('')}
            </select>
            ${icon('chevron-down')}
          </label>
          <label class="select-wrap">
            <select data-stock-status aria-label="Filter by stock status">
              <option value="all"${state.stockStatus === 'all' ? ' selected' : ''}>Stock status</option>
              <option value="in"${state.stockStatus === 'in' ? ' selected' : ''}>In stock</option>
              <option value="low"${state.stockStatus === 'low' ? ' selected' : ''}>Low stock</option>
              <option value="out"${state.stockStatus === 'out' ? ' selected' : ''}>Out of stock</option>
            </select>
            ${icon('chevron-down')}
          </label>
          <button class="button button--secondary export-button" type="button" data-export="stocks">
            ${icon('download')} Export list
          </button>
        </div>

        ${medicines.length ? `
          <div class="stocks-grid">
            ${medicines.map((medicine) => medicineCard(medicine)).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <span class="empty-state__icon">${icon('search')}</span>
            <strong>No medicines found</strong>
            <p>Try a different medicine name, type, or stock status.</p>
          </div>
        `}

        <footer class="stocks-foot">
          ${state.role === 'superadmin'
            ? '<span>Showing all 12 medicines</span>'
            : '<span>Showing all 12 medicines</span><span class="stocks-foot__workspace">Bayugo Health Center&nbsp; / &nbsp;Admin workspace</span>'}
          <span class="stocks-foot__right">Last stock update · Today, 09:38 AM · Paolo Reyes</span>
        </footer>
      </section>
    `;
  }

  function medicineCard(medicine) {
    const status = stockStatus(medicine);
    const low = status === 'Low stock' || status === 'Out of stock';

    return `
      <article class="medicine-card" role="button" tabindex="0" data-stock-id="${escapeHtml(medicine.id)}" aria-label="Open stock details for ${escapeHtml(medicine.name)}">
        <div class="medicine-card__head">
          <span class="medicine-icon${low ? ' is-low' : ''}">${low ? icon('alert') : icon('pill')}</span>
          <div class="medicine-card__title">
            <h3>${escapeHtml(medicine.name)}</h3>
            <p>${escapeHtml(medicine.strength)} · ${escapeHtml(medicine.form)}</p>
          </div>
          <span class="badge ${stockBadgeClass(status)}">${escapeHtml(status)}</span>
        </div>
        <div class="medicine-card__bottom">
          <span class="medicine-card__quantity">${medicine.quantity.toLocaleString('en-US')} <small>${escapeHtml(medicine.unit)}</small></span>
          <div class="medicine-card__meta">
            <span>Min. ${medicine.min.toLocaleString('en-US')}</span>
            <strong>Exp. ${escapeHtml(medicine.expiry)}</strong>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     Patient log
     ------------------------------------------------------------------------ */

  function renderPatientLog() {
    const user = USERS[state.role];
    const base = patientBaseFiltered();
    const baseCounts = patientCounts(base);
    const patients = filteredPatients();
    const pageSize = 6;
    const totalPages = Math.max(1, Math.ceil(patients.length / pageSize));
    state.patientPage = Math.min(Math.max(1, state.patientPage), totalPages);
    const start = (state.patientPage - 1) * pageSize;
    const pagePatients = patients.slice(start, start + pageSize);
    const services = [...new Set(state.patients.map((patient) => patient.service))].sort();
    const sourceLabel = state.role === 'superadmin' ? 'Last updated by' : 'Recorded by';
    const actionLabel = state.role === 'superadmin' ? 'Review / edit' : 'Edit record';

    return `
      <section aria-labelledby="patientLogTitle">
        ${pageHeading({
          id: 'patientLogTitle',
          eyebrow: user.context,
          title: 'Patient log',
          sub: state.role === 'superadmin'
            ? 'Review patient visits and keep records accountable.'
            : 'A complete picture of every patient visit.',
          actions: `<button class="button button--primary" type="button" data-add-patient>${icon('plus')} Check in patient</button>`
        })}

        <div class="log-toolbar" role="search">
          <label class="search-field">
            ${icon('search')}
            <input id="patientSearch" type="search" placeholder="Search patient name or number" autocomplete="off"
              value="${escapeHtml(state.patientSearch)}" data-patient-search aria-label="Search patient name or number">
          </label>
          <label class="select-wrap">
            <select data-patient-date aria-label="Filter by date">
              <option value="today"${state.patientDate === 'today' ? ' selected' : ''}>Today · 22 Nov 2026</option>
              <option value="yesterday"${state.patientDate === 'yesterday' ? ' selected' : ''}>Yesterday · 21 Nov 2026</option>
              <option value="week"${state.patientDate === 'week' ? ' selected' : ''}>This week · 16–22 Nov</option>
            </select>
            ${icon('chevron-down')}
          </label>
          <label class="select-wrap">
            <select data-patient-service aria-label="Filter by service">
              <option value="all"${state.patientService === 'all' ? ' selected' : ''}>Service</option>
              ${services.map((service) => `<option value="${escapeHtml(service)}"${state.patientService === service ? ' selected' : ''}>${escapeHtml(service)}</option>`).join('')}
            </select>
            ${icon('chevron-down')}
          </label>
          <button class="button button--secondary export-button" type="button" data-export="patients">
            ${icon('download')} Export log
          </button>
        </div>

        <div class="log-controls">
          <div class="log-tabs" role="tablist" aria-label="Patient status filter">
            ${logTab('all', 'All visits', baseCounts.all)}
            ${logTab('waiting', 'Waiting', baseCounts.waiting)}
            ${logTab('consult', 'In consultation', baseCounts.consult)}
            ${logTab('completed', 'Completed', baseCounts.completed)}
          </div>
          <button class="sort-button" type="button" data-toggle-sort>
            ${state.patientSort === 'newest' ? 'Newest check-in first' : 'Oldest check-in first'}
            ${icon('chevron-down')}
          </button>
        </div>

        ${pagePatients.length ? `
          <div class="patient-grid">
            ${pagePatients.map((patient) => patientCard(patient, sourceLabel, actionLabel)).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <span class="empty-state__icon">${icon('search')}</span>
            <strong>No patient visits found</strong>
            <p>Try another name, service, date, or status filter.</p>
          </div>
        `}

        <footer class="log-foot">
          <span>Showing ${patients.length ? start + 1 : 0}–${Math.min(start + pageSize, patients.length)} of ${patients.length} ${plural(patients.length, 'visit')}</span>
          ${pagination(totalPages)}
        </footer>
      </section>
    `;
  }

  function logTab(value, label, count) {
    return `
      <button class="log-tab ${state.patientStatus === value ? 'is-active' : ''}" type="button" role="tab"
        aria-selected="${state.patientStatus === value}" data-patient-status="${escapeHtml(value)}">
        ${escapeHtml(label)} <span>${count}</span>
      </button>
    `;
  }

  function patientCard(patient, sourceLabel, actionLabel) {
    return `
      <article class="patient-card">
        <div class="patient-card__head">
          <div>
            <h3>${escapeHtml(patient.name)}</h3>
            <p>${escapeHtml(patient.id)} &nbsp;·&nbsp; ${patient.age} years &nbsp;·&nbsp; ${escapeHtml(patient.sex)}</p>
          </div>
          ${statusBadge(patient.status)}
        </div>
        <div class="patient-card__details">
          <div>
            <span>Service</span>
            <strong>${escapeHtml(patient.service)}</strong>
          </div>
          <div>
            <span>Check-in</span>
            <strong>${escapeHtml(patient.checkin)}</strong>
          </div>
        </div>
        <div class="patient-card__foot">
          <p>${escapeHtml(sourceLabel)} ${escapeHtml(patient.recordedBy)}</p>
          <button class="record-button" type="button" data-edit-patient="${escapeHtml(patient.id)}">
            ${escapeHtml(actionLabel)} ${icon('arrow-up-right')}
          </button>
        </div>
      </article>
    `;
  }

  function pagination(totalPages) {
    const page = state.patientPage;
    let pages = [];

    if (totalPages <= 7) {
      pages = Array.from({ length: totalPages }, (_, index) => index + 1);
    } else if (page <= 2 || page >= totalPages - 1) {
      pages = [1, 'ellipsis', totalPages];
    } else {
      pages = [1, 'ellipsis', page, 'ellipsis', totalPages];
    }

    return `
      <nav class="pagination" aria-label="Patient log pages">
        <button class="page-button" type="button" data-page="${Math.max(1, page - 1)}" aria-label="Previous page" ${page === 1 ? 'disabled' : ''}>
          ${icon('chevron-left')}
        </button>
        ${pages.map((entry) => (
          entry === 'ellipsis'
            ? '<span class="page-ellipsis">…</span>'
            : `<button class="page-button${entry === page ? ' is-active' : ''}" type="button" data-page="${entry}" aria-label="Page ${entry}"${entry === page ? ' aria-current="page"' : ''}>${entry}</button>`
        )).join('')}
        <button class="page-button" type="button" data-page="${Math.min(totalPages, page + 1)}" aria-label="Next page" ${page === totalPages ? 'disabled' : ''}>
          ${icon('chevron-right')}
        </button>
      </nav>
    `;
  }

  /* ------------------------------------------------------------------------
     Popovers and mobile navigation
     ------------------------------------------------------------------------ */

  const POPOVERS = {
    date: { button: '#dateButton', panel: '#datePopover' },
    notification: { button: '#bellButton', panel: '#notificationPopover' },
    user: { button: '#userButton', panel: '#userPopover' }
  };

  function closePopovers(except = '') {
    Object.entries(POPOVERS).forEach(([name, { button, panel }]) => {
      if (name === except) return;
      const panelEl = $(panel);
      const buttonEl = $(button);
      if (panelEl) panelEl.hidden = true;
      if (buttonEl) buttonEl.setAttribute('aria-expanded', 'false');
    });
  }

  function togglePopover(name) {
    const config = POPOVERS[name];
    if (!config) return;
    const panel = $(config.panel);
    const button = $(config.button);
    const willOpen = panel.hidden;
    closePopovers(willOpen ? name : '');
    panel.hidden = !willOpen;
    button.setAttribute('aria-expanded', String(willOpen));
  }

  function setMobileNav(open) {
    app.classList.toggle('is-nav-open', open);
    sidebarScrim.hidden = !open;
    $('#menuButton').setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  function closeMobileNav() {
    setMobileNav(false);
  }

  /* ------------------------------------------------------------------------
     Toast / dialog helpers
     ------------------------------------------------------------------------ */

  let toastTimer = 0;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-show');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-show'), 3200);
  }

  function openDialog(markup) {
    dialogContent.innerHTML = markup;
    closePopovers();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    dialogContent.innerHTML = '';
  }

  function dialogCloseButton() {
    return `<button class="dialog-close" type="button" data-close-dialog aria-label="Close dialog">${icon('close')}</button>`;
  }

  /* ------------------------------------------------------------------------
     Dialogs
     ------------------------------------------------------------------------ */

  function openStockDialog(medicineId) {
    const medicine = state.medicines.find((item) => item.id === medicineId) || state.medicines[0];
    const user = USERS[state.role];
    const action = state.role === 'superadmin' ? 'Update inventory' : 'Record stock';

    openDialog(`
      <form data-form="stock" novalidate>
        <div class="dialog-head">
          <div>
            <h2 id="dialogTitle">${action}</h2>
            <p>Keep the medicine count accurate for ${escapeHtml(user.org)}.</p>
          </div>
          ${dialogCloseButton()}
        </div>
        <div class="dialog-body">
          <div class="form-grid">
            <label class="field field--full">
              <span>Medicine</span>
              <select name="medicine" data-stock-select required>
                ${state.medicines.map((item) => `
                  <option value="${escapeHtml(item.id)}"${item.id === medicine.id ? ' selected' : ''}>
                    ${escapeHtml(item.name)} · ${escapeHtml(item.strength)} ${escapeHtml(item.form)}
                  </option>
                `).join('')}
              </select>
            </label>
            <label class="field">
              <span>Quantity on hand</span>
              <input name="quantity" type="number" min="0" step="1" inputmode="numeric" value="${medicine.quantity}" required data-stock-quantity>
              <small data-stock-unit>${escapeHtml(medicine.unit)}</small>
            </label>
            <label class="field">
              <span>Minimum level</span>
              <input name="minimum" type="number" min="0" step="1" inputmode="numeric" value="${medicine.min}" required data-stock-minimum>
              <small>Low-stock threshold</small>
            </label>
            <label class="field field--full">
              <span>Stock note <em>optional</em></span>
              <textarea name="note" placeholder="e.g. Delivery received from the city health office"></textarea>
            </label>
          </div>
          <p class="form-note">${icon('info')} Changes are recorded under ${escapeHtml(user.name)} and reflected in the stock summary immediately.</p>
        </div>
        <div class="dialog-foot">
          <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
          <button class="button button--primary" type="submit">${action}</button>
        </div>
      </form>
    `);
  }

  function openCheckInDialog() {
    const user = USERS.admin;

    openDialog(`
      <form data-form="check-in" novalidate>
        <div class="dialog-head">
          <div>
            <h2 id="dialogTitle">Check in patient</h2>
            <p>Add a new visit to today’s patient log.</p>
          </div>
          ${dialogCloseButton()}
        </div>
        <div class="dialog-body">
          <div class="form-grid">
            <label class="field field--full">
              <span>Patient name</span>
              <input name="name" type="text" autocomplete="off" placeholder="Full name" required>
            </label>
            <label class="field">
              <span>Age</span>
              <input name="age" type="number" min="0" max="120" inputmode="numeric" placeholder="0" required>
            </label>
            <label class="field">
              <span>Sex</span>
              <select name="sex" required>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </label>
            <label class="field field--full">
              <span>Service</span>
              <select name="service" required>
                ${[...new Set(state.patients.map((patient) => patient.service))].sort().map((service) => `
                  <option value="${escapeHtml(service)}">${escapeHtml(service)}</option>
                `).join('')}
              </select>
            </label>
            <label class="field field--full">
              <span>Visit status</span>
              <select name="status" required>
                <option value="Waiting">Waiting</option>
                <option value="In consultation">In consultation</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
          </div>
          <p class="form-note">${icon('info')} The check-in time and patient number are added automatically. This demo saves changes in the browser.</p>
        </div>
        <div class="dialog-foot">
          <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
          <button class="button button--primary" type="submit">Save check-in</button>
        </div>
      </form>
    `);
  }

  function openEditPatientDialog(patientId) {
    const patient = state.patients.find((item) => item.id === patientId);
    if (!patient) return;
    const isSuper = state.role === 'superadmin';

    openDialog(`
      <form data-form="edit-patient" data-patient-id="${escapeHtml(patient.id)}" novalidate>
        <div class="dialog-head">
          <div>
            <h2 id="dialogTitle">${isSuper ? 'Review / edit record' : 'Edit record'}</h2>
            <p>${escapeHtml(patient.name)} · ${escapeHtml(patient.id)}</p>
          </div>
          ${dialogCloseButton()}
        </div>
        <div class="dialog-body">
          <div class="form-grid">
            <label class="field field--full">
              <span>Patient name</span>
              <input name="name" type="text" value="${escapeHtml(patient.name)}" required>
            </label>
            <label class="field">
              <span>Age</span>
              <input name="age" type="number" min="0" max="120" value="${patient.age}" required>
            </label>
            <label class="field">
              <span>Sex</span>
              <select name="sex" required>
                <option value="Female"${patient.sex === 'Female' ? ' selected' : ''}>Female</option>
                <option value="Male"${patient.sex === 'Male' ? ' selected' : ''}>Male</option>
              </select>
            </label>
            <label class="field field--full">
              <span>Service</span>
              <select name="service" required>
                ${[...new Set(state.patients.map((item) => item.service))].sort().map((service) => `
                  <option value="${escapeHtml(service)}"${patient.service === service ? ' selected' : ''}>${escapeHtml(service)}</option>
                `).join('')}
              </select>
            </label>
            <label class="field field--full">
              <span>Visit status</span>
              <select name="status" required>
                <option value="Waiting"${patient.status === 'Waiting' ? ' selected' : ''}>Waiting</option>
                <option value="In consultation"${patient.status === 'In consultation' ? ' selected' : ''}>In consultation</option>
                <option value="Completed"${patient.status === 'Completed' ? ' selected' : ''}>Completed</option>
              </select>
            </label>
          </div>
          <p class="form-note">${icon('info')} ${isSuper ? 'Superadmin changes update the accountability trail for this record.' : 'Changes are saved under your admin account.'}</p>
        </div>
        <div class="dialog-foot">
          <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
          <button class="button button--primary" type="submit">Save changes</button>
        </div>
      </form>
    `);
  }

  function openSettingsDialog() {
    const user = USERS[state.role];

    openDialog(`
      <form data-form="settings">
        <div class="dialog-head">
          <div>
            <h2 id="dialogTitle">Workspace settings</h2>
            <p>Preferences for ${escapeHtml(user.name)} and ${escapeHtml(user.org)}.</p>
          </div>
          ${dialogCloseButton()}
        </div>
        <div class="dialog-body">
          <div class="form-grid">
            <label class="field">
              <span>Signed-in account</span>
              <input type="text" value="${escapeHtml(user.name)}" readonly>
            </label>
            <label class="field">
              <span>Workspace role</span>
              <input type="text" value="${escapeHtml(user.role)}" readonly>
            </label>
          </div>
          <div style="margin-top:16px">
            <div class="preference-row">
              <div><strong>Low-stock alerts</strong><small>Notify me when a medicine falls below its minimum.</small></div>
              <label class="switch"><input type="checkbox" name="lowStock"${state.preferences.lowStock ? ' checked' : ''}><span></span></label>
            </div>
            <div class="preference-row">
              <div><strong>New check-in notifications</strong><small>Show activity from the front desk as it happens.</small></div>
              <label class="switch"><input type="checkbox" name="checkIns"${state.preferences.checkIns ? ' checked' : ''}><span></span></label>
            </div>
            <div class="preference-row">
              <div><strong>Weekly center summary</strong><small>Receive the Monday operations digest.</small></div>
              <label class="switch"><input type="checkbox" name="weekly"${state.preferences.weekly ? ' checked' : ''}><span></span></label>
            </div>
          </div>
        </div>
        <div class="dialog-foot">
          <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
          <button class="button button--primary" type="submit">Save preferences</button>
        </div>
      </form>
    `);
  }

  function openHelpDialog() {
    openDialog(`
      <div class="dialog-head">
        <div>
          <h2 id="dialogTitle">Help &amp; support</h2>
          <p>We’re here for the people behind the care.</p>
        </div>
        ${dialogCloseButton()}
      </div>
      <div class="dialog-body">
        <div class="help-options">
          <a class="help-option" href="tel:+639175551234">
            <span class="help-option__icon">${icon('device')}</span>
            <span><strong>Call the health center</strong><small>+63 917 555 1234 · Mon–Sat, 8:00 AM–5:00 PM</small></span>
          </a>
          <a class="help-option" href="mailto:workspace@bayugo.ph">
            <span class="help-option__icon">${icon('help')}</span>
            <span><strong>Email workspace support</strong><small>workspace@bayugo.ph · Replies within one working day</small></span>
          </a>
          <div class="help-option">
            <span class="help-option__icon">${icon('shield')}</span>
            <span><strong>Data and access concerns</strong><small>Ask the superadmin before changing patient records.</small></span>
          </div>
        </div>
        <p class="help-note">For urgent clinical concerns, follow the health center’s escalation protocol. This demo workspace uses sample data only.</p>
      </div>
      <div class="dialog-foot">
        <button class="button button--primary" type="button" data-close-dialog>Close</button>
      </div>
    `);
  }

  function openSignedOutDialog() {
    openDialog(`
      <div class="dialog-head">
        <div>
          <h2 id="dialogTitle">Sign out of the workspace?</h2>
          <p>You’ll need your staff account to sign back in.</p>
        </div>
        ${dialogCloseButton()}
      </div>
      <div class="dialog-body">
        <p style="font-size:11px;line-height:1.7;color:#52627c">This demo keeps workspace changes in browser memory. Signing out returns you to the staff login screen.</p>
      </div>
      <div class="dialog-foot">
        <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
        <button class="button button--primary" type="button" data-confirm-sign-out>Sign out</button>
      </div>
    `);
  }

  /* ------------------------------------------------------------------------
     CSV export
     ------------------------------------------------------------------------ */

  function downloadCsv(filename, rows) {
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportStocks() {
    const rows = [
      ['Medicine', 'Strength', 'Form', 'Status', 'Quantity', 'Unit', 'Minimum', 'Expiry'],
      ...state.medicines.map((medicine) => [
        medicine.name,
        medicine.strength,
        medicine.form,
        stockStatus(medicine),
        medicine.quantity,
        medicine.unit,
        medicine.min,
        medicine.expiry
      ])
    ];
    downloadCsv('bayugo-medicine-stocks-2026-11-22.csv', rows);
    showToast('Medicine stock list exported.');
  }

  function exportPatients() {
    const rows = [
      ['Patient', 'Patient number', 'Age', 'Sex', 'Service', 'Check-in', 'Status', 'Recorded by'],
      ...filteredPatients().map((patient) => [
        patient.name,
        patient.id,
        patient.age,
        patient.sex,
        patient.service,
        patient.checkin,
        patient.status,
        patient.recordedBy
      ])
    ];
    downloadCsv('bayugo-patient-log-2026-11-22.csv', rows);
    showToast('Patient log exported.');
  }

  /* ------------------------------------------------------------------------
     Data mutations
     ------------------------------------------------------------------------ */

  function submitStockForm(form) {
    const medicine = state.medicines.find((item) => item.id === form.medicine.value);
    if (!medicine) return;

    const quantity = Number(form.quantity.value);
    const minimum = Number(form.minimum.value);

    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(minimum) || minimum < 0) {
      showToast('Enter valid stock quantities.');
      return;
    }

    medicine.quantity = Math.round(quantity);
    medicine.min = Math.round(minimum);

    closeDialog();
    render();
    showToast(`${medicine.name} stock updated to ${medicine.quantity.toLocaleString('en-US')} ${medicine.unit}.`);
  }

  function submitCheckInForm(form) {
    const name = form.name.value.trim();
    const age = Number(form.age.value);

    if (!name || !Number.isFinite(age) || age < 0) {
      showToast('Enter the patient’s name and age.');
      return;
    }

    const maxNumber = state.patients.reduce((max, patient) => {
      const number = Number(patient.id.split('-').pop());
      return Number.isFinite(number) ? Math.max(max, number) : max;
    }, 148);

    const nextId = `BK-2026-${String(maxNumber + 1).padStart(4, '0')}`;
    const newPatient = {
      id: nextId,
      name,
      age: Math.round(age),
      sex: form.sex.value,
      service: form.service.value,
      status: form.status.value,
      minutes: 10 * 60 + 5,
      checkin: '10:05 AM',
      recordedBy: USERS[state.role].name,
      day: 'today'
    };

    state.patients.unshift(newPatient);
    state.patientSearch = '';
    state.patientService = 'all';
    state.patientDate = 'today';
    state.patientStatus = 'all';
    state.patientSort = 'newest';
    state.patientPage = 1;

    closeDialog();
    render();
    showToast(`${name} checked in as ${nextId}.`);
  }

  function submitEditPatientForm(form) {
    const patient = state.patients.find((item) => item.id === form.dataset.patientId);
    if (!patient) return;

    const name = form.name.value.trim();
    const age = Number(form.age.value);

    if (!name || !Number.isFinite(age) || age < 0) {
      showToast('Enter the patient’s name and age.');
      return;
    }

    patient.name = name;
    patient.age = Math.round(age);
    patient.sex = form.sex.value;
    patient.service = form.service.value;
    patient.status = form.status.value;
    patient.recordedBy = USERS[state.role].name;

    closeDialog();
    render();
    showToast(`${name}’s visit record has been updated.`);
  }

  function submitSettingsForm(form) {
    state.preferences.lowStock = form.lowStock.checked;
    state.preferences.checkIns = form.checkIns.checked;
    state.preferences.weekly = form.weekly.checked;
    closeDialog();
    showToast('Workspace preferences saved.');
  }

  /* ------------------------------------------------------------------------
     Event handlers
     ------------------------------------------------------------------------ */

  document.addEventListener('click', (event) => {
    const passwordToggle = event.target.closest('[data-pw-toggle]');
    if (passwordToggle) {
      event.preventDefault();
      togglePasswordVisibility(passwordToggle);
      return;
    }

    const target = event.target;

    const routeLink = target.closest('[data-route-link]');
    if (routeLink) {
      event.preventDefault();
      setRoute(state.role, routeLink.dataset.routeLink);
      closeMobileNav();
      closePopovers();
      return;
    }

    const goView = target.closest('[data-go-view]');
    if (goView) {
      setRoute(state.role, goView.dataset.goView);
      closePopovers();
      return;
    }

    if (target.closest('[data-brand-link]')) {
      closeMobileNav();
      closePopovers();
    }

    if (target.closest('#menuButton')) {
      setMobileNav(!app.classList.contains('is-nav-open'));
      return;
    }

    if (target.closest('#sidebarScrim')) {
      closeMobileNav();
      return;
    }

    if (target.closest('#dateButton') || target.closest('[data-open-date]')) {
      togglePopover('date');
      return;
    }

    if (target.closest('#bellButton')) {
      togglePopover('notification');
      return;
    }

    if (target.closest('#userButton')) {
      togglePopover('user');
      return;
    }

    const dateOption = target.closest('[data-date-option]');
    if (dateOption) {
      state.snapshotByRole[state.role] = dateOption.dataset.dateOption;
      closePopovers();
      render();
      showToast(`Workspace snapshot set to ${dateOption.dataset.dateOption}.`);
      return;
    }

    const notificationItem = target.closest('[data-notification-id]');
    if (notificationItem) {
      const notification = state.notifications.find((item) => item.id === notificationItem.dataset.notificationId);
      if (notification) {
        notification.unread = false;
        closePopovers();
        updateChrome();
        setRoute(state.role, notification.view);
      }
      return;
    }

    if (target.closest('#markAllRead')) {
      state.notifications.forEach((notification) => { notification.unread = false; });
      updateChrome();
      showToast('All notifications marked as read.');
      return;
    }

    if (target.closest('[data-open-settings]')) {
      closePopovers();
      openSettingsDialog();
      return;
    }

    if (target.closest('[data-open-help]')) {
      closePopovers();
      openHelpDialog();
      return;
    }

    const loginRoleButton = target.closest('[data-login-role]');
    if (loginRoleButton) {
      state.loginRole = loginRoleButton.dataset.loginRole;
      $$('[data-login-role]').forEach((button) => {
        const active = button.dataset.loginRole === state.loginRole;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', String(active));
      });
      const demoButton = $('[data-demo-staff-login]');
      if (demoButton) {
        demoButton.innerHTML = `${icon('check-circle')} Use demo ${escapeHtml(USERS[state.loginRole].role)} account`;
      }
      const hint = $('[data-login-hint]');
      if (hint) {
        const demoUser = USERS[state.loginRole];
        hint.textContent = `Demo ${demoUser.role} account: ${demoUser.email} · password ${DEMO_PASSWORD}`;
      }
      const error = $('[data-error="staff-login"]');
      if (error) error.textContent = '';
      return;
    }

    if (target.closest('[data-demo-staff-login]')) {
      const form = $('form[data-form="staff-login"]');
      if (!form) return;
      form.email.value = USERS[state.loginRole].email;
      form.password.value = DEMO_PASSWORD;
      form.requestSubmit();
      return;
    }

    if (target.closest('[data-confirm-sign-out]')) {
      state.authenticated = false;
      state.accountEmail = '';
      state.pendingRoute = null;
      writeSession(AUTH_KEY, null);
      writeSession(ACCOUNT_KEY, null);
      writeSession(ROLE_KEY, null);
      closeDialog();
      closeMobileNav();
      closePopovers();
      if (window.location.hash === '#login') render();
      else window.location.hash = '#login';
      return;
    }

    if (target.closest('[data-sign-out]')) {
      closePopovers();
      openSignedOutDialog();
      return;
    }

    const historyButton = target.closest('[data-history-tab]');
    if (historyButton) {
      state.historyTab = historyButton.dataset.historyTab;
      renderView();
      return;
    }

    const stockAction = target.closest('[data-stock-action]');
    if (stockAction) {
      openStockDialog(state.medicines[0].id);
      return;
    }

    const stockCard = target.closest('[data-stock-id]');
    if (stockCard) {
      openStockDialog(stockCard.dataset.stockId);
      return;
    }

    if (target.closest('[data-add-patient]')) {
      openCheckInDialog();
      return;
    }

    const editPatient = target.closest('[data-edit-patient]');
    if (editPatient) {
      openEditPatientDialog(editPatient.dataset.editPatient);
      return;
    }

    const statusTab = target.closest('[data-patient-status]');
    if (statusTab) {
      state.patientStatus = statusTab.dataset.patientStatus;
      state.patientPage = 1;
      renderView();
      return;
    }

    if (target.closest('[data-toggle-sort]')) {
      state.patientSort = state.patientSort === 'newest' ? 'oldest' : 'newest';
      state.patientPage = 1;
      renderView();
      return;
    }

    const pageButton = target.closest('[data-page]');
    if (pageButton && !pageButton.disabled) {
      state.patientPage = Number(pageButton.dataset.page);
      renderView();
      viewRoot.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const exportButton = target.closest('[data-export]');
    if (exportButton) {
      if (exportButton.dataset.export === 'stocks') exportStocks();
      else exportPatients();
      return;
    }

    if (target.closest('[data-close-dialog]')) {
      closeDialog();
      return;
    }

    if (!target.closest('.menu-anchor')) {
      closePopovers();
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;

    if (target.matches('[data-stock-search]')) {
      state.stockSearch = target.value;
      const scroll = viewRoot.scrollTop;
      renderView();
      viewRoot.scrollTop = scroll;
      focusSearchInput('stockSearch');
      return;
    }

    if (target.matches('[data-patient-search]')) {
      state.patientSearch = target.value;
      state.patientPage = 1;
      const scroll = viewRoot.scrollTop;
      renderView();
      viewRoot.scrollTop = scroll;
      focusSearchInput('patientSearch');
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;

    if (target.matches('[data-stock-type]')) {
      state.stockType = target.value;
      renderView();
      return;
    }

    if (target.matches('[data-stock-status]')) {
      state.stockStatus = target.value;
      renderView();
      return;
    }

    if (target.matches('[data-patient-date]')) {
      state.patientDate = target.value;
      state.patientPage = 1;
      renderView();
      return;
    }

    if (target.matches('[data-patient-service]')) {
      state.patientService = target.value;
      state.patientPage = 1;
      renderView();
      return;
    }

    if (target.matches('[data-stock-select]')) {
      const medicine = state.medicines.find((item) => item.id === target.value);
      if (medicine) {
        const form = target.closest('form');
        form.quantity.value = medicine.quantity;
        form.minimum.value = medicine.min;
        form.querySelector('[data-stock-unit]').textContent = medicine.unit;
      }
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.matches('form[data-form]')) return;
    event.preventDefault();

    if (form.dataset.form !== 'staff-login' && !form.reportValidity()) return;

    switch (form.dataset.form) {
      case 'stock':
        submitStockForm(form);
        break;
      case 'check-in':
        submitCheckInForm(form);
        break;
      case 'edit-patient':
        submitEditPatientForm(form);
        break;
      case 'settings':
        submitSettingsForm(form);
        break;
      case 'staff-login':
        submitStaffLogin(form);
        break;
      default:
        break;
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.medicine-card[data-stock-id]')) {
      event.preventDefault();
      openStockDialog(event.target.dataset.stockId);
    }

    if (event.key === 'Escape') {
      closePopovers();
      closeMobileNav();
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  window.addEventListener('hashchange', () => {
    readRoute();

    if (state.screen === 'app' && !state.authenticated) {
      state.pendingRoute = { role: state.role, view: state.view };
      window.location.replace('#login');
      return;
    }

    if (state.screen === 'login' && state.authenticated) {
      goToPendingRoute();
      return;
    }

    closeMobileNav();
    closePopovers();

    if (state.screen === 'app' && guardRoute()) {
      render();
      viewRoot.scrollTop = 0;
      return;
    }

    render();
    viewRoot.scrollTop = 0;
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 860) closeMobileNav();
  });

  /* ------------------------------------------------------------------------
     Utilities and boot
     ------------------------------------------------------------------------ */

  function focusSearchInput(id) {
    window.requestAnimationFrame(() => {
      const input = document.getElementById(id);
      if (!input) return;
      input.focus();
      const value = input.value;
      if (typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(value.length, value.length);
      }
    });
  }

  function goToPendingRoute() {
    const role = sessionRole() || state.loginRole;
    const pending = state.pendingRoute;
    state.pendingRoute = null;

    const view = pending && VIEWS[pending.view] ? pending.view : 'data';
    const denied = Boolean(pending && pending.role !== role);

    state.role = role;
    setRoute(role, view);

    if (denied) {
      showToast(restrictedNotice(pending.role, role));
    }
  }

  function boot() {
    readRoute();

    if (state.screen === 'login') {
      if (state.authenticated) {
        goToPendingRoute();
        return;
      }
      normalizeRoute();
      render();
      return;
    }

    if (!state.authenticated) {
      state.pendingRoute = { role: state.role, view: state.view };
      window.location.replace('#login');
      return;
    }

    if (guardRoute()) {
      render();
      return;
    }

    normalizeRoute();
    render();
  }

  boot();
})();
