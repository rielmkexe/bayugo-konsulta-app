/* ==========================================================================
   BayuGo-Konsulta — resident app logic
   Plain JavaScript, no build step. Data persists in localStorage.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Helpers
   * ------------------------------------------------------------------ */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad = (value) => String(value).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parseISO = (value) => new Date(`${value}T00:00:00`);
  const addDays = (date, days) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  };
  const startOfWeek = (date) => addDays(date, -date.getDay());
  const todayISO = () => iso(new Date());
  const tomorrowISO = () => iso(addDays(new Date(), 1));
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
  const initials = (name) => name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const fmtLong = (value) => parseISO(value).toLocaleDateString('en-PH', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
  const fmtShort = (value) => parseISO(value).toLocaleDateString('en-PH', {
    month: 'short', day: 'numeric',
  });
  const relativeDate = (value) => {
    if (value === todayISO()) return 'Today';
    if (value === tomorrowISO()) return 'Tomorrow';
    return fmtLong(value);
  };

  const debounce = (fn, wait = 120) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  /* ------------------------------------------------------------------ *
   *  Static data
   * ------------------------------------------------------------------ */

  const STORAGE_KEY = 'bayugo-konsulta-app-v1';
  const PATIENT_NO = '2026-1234';

  const DEFAULT_PROFILE = {
    first: 'Katherine',
    middle: 'C.',
    last: 'Salvacion',
    birthdate: '1998-06-14',
    sex: 'Female',
    phone: '+63 917 555 1234',
    email: 'katherine.salvacion@email.com',
    address: 'Brgy. Bayugo, Meycauayan, Bulacan',
  };

  const SERVICES = [
    { id: 'general', name: 'General Consultation', desc: 'Check-ups, common illnesses, and prescriptions', icon: 'stethoscope' },
    { id: 'maternal', name: 'Maternal & Child Health', desc: 'Prenatal care, newborn check-ups, and pediatric vitamins', icon: 'mother' },
    { id: 'vaccines', name: 'Vaccinations', desc: 'Free infant immunization and community vaccines', icon: 'syringe' },
    { id: 'family-planning', name: 'Family Planning', desc: 'Contraceptives, counselling, and reproductive health', icon: 'family' },
    { id: 'maintenance', name: 'Maintenance', desc: 'Hypertension and diabetes medicine supplies, etc', icon: 'pill' },
    { id: 'dental', name: 'Dental Care', desc: 'Basic dental check-ups, extraction, and oral health', icon: 'tooth' },
  ];

  const ANNOUNCEMENTS = [
    {
      title: 'Free Pediatric Vaccination',
      sub: 'Barangay Bayugo Health Center',
      body: 'Bring your child’s vaccination card for free routine immunizations. Available for infants and children up to 5 years old.',
      when: 'Saturday • 8:00 AM – 12:00 PM',
      where: 'Barangay Bayugo Health Center',
      service: 'vaccines',
      cta: 'Book vaccination',
    },
    {
      title: 'Deworming Day',
      sub: 'All children 1–12 years old',
      body: 'Free deworming tablets will be given to children aged 1 to 12. No appointment is needed — walk-ins are welcome.',
      when: 'Sunday • 8:00 AM – 11:00 AM',
      where: 'Barangay Bayugo Health Center',
      service: 'maternal',
      cta: 'Book check-up',
    },
    {
      title: 'Health Center Schedule',
      sub: 'Monday to Friday • 8:00 AM – 5:00 PM',
      body: 'Regular consultations, prenatal check-ups, and dental services are available on weekdays. The health center is closed on weekends except for scheduled outreach programs.',
      when: 'Mon–Fri • 8:00 AM – 5:00 PM',
      where: 'Barangay Bayugo Health Center',
      service: null,
      cta: 'View health services',
    },
  ];

  const DEFAULT_NOTIFICATIONS = [
    {
      id: 'n1',
      type: 'appointment',
      title: 'Appointment Reminder',
      body: 'Your General Consultation is Tomorrow at 9:00 AM.',
      time: '12m ago',
      icon: 'bell',
    },
    {
      id: 'n2',
      type: 'records',
      title: 'E-Reseta & Medical Certificate is Available',
      body: 'Your recent Maternal & Child Health E-Reseta results can now be viewed in your Health Records.',
      time: '2h ago',
      icon: 'file',
    },
    {
      id: 'n3',
      type: 'announcement',
      title: 'Welcome to BayuGo-Konsulta App!',
      body: 'You can now use it for your medical care assistance.',
      time: '1 wk ago',
      icon: 'handshake',
    },
    {
      id: 'n4',
      type: 'checkin',
      title: 'Check-in confirmed',
      body: 'You checked in at Barangay Bayugo Health Center for your General Consultation.',
      time: '3d ago',
      icon: 'qr',
    },
    {
      id: 'n5',
      type: 'announcement',
      title: 'Free Pediatric Vaccination',
      body: 'Bring your child’s vaccination card to the health center this Saturday, 8:00 AM – 12:00 PM.',
      time: '5d ago',
      icon: 'syringe',
    },
  ];

  const HISTORIES = {
    luisa: {
      name: 'Luisa Salvacion',
      relation: 'Mother • Shared family member',
      access: 'Shared by Luisa • View only access',
      accessType: 'shared',
      summary: [
        { label: 'Ongoing condition', value: 'Hypertension' },
        { label: 'Ongoing condition', value: 'Penicillin allergy' },
        { label: 'Current Medication', value: 'Amlodipine • As prescribed', wide: true },
      ],
      visits: [
        {
          title: 'Blood Pressure follow-up',
          date: '15 Nov 2026',
          status: 'Completed',
          doctor: 'Dr. Vicky Dela Cruz',
          note: 'Blood pressure reviewed. Continue the care plan and return for follow-up.',
        },
        {
          title: 'General Consultation',
          date: '12 Aug 2026',
          status: 'Completed',
          doctor: 'Dr. Vicky Dela Cruz',
          note: 'Routine wellness check and medication review.',
        },
      ],
    },
    katherine: {
      name: 'Katherine C. Salvacion',
      relation: 'Your health record',
      access: 'Your record • Full access',
      accessType: 'own',
      summary: [
        { label: 'Blood type', value: 'O+' },
        { label: 'Ongoing condition', value: 'Migraine' },
        { label: 'Current Medication', value: 'Paracetamol • As needed', wide: true },
      ],
      visits: [
        {
          title: 'General Consultation',
          date: '12 Aug 2026',
          status: 'Completed',
          doctor: 'Dr. Vicky Dela Cruz',
          note: 'Routine wellness check. Advised hydration, rest, and follow-up if headaches persist.',
        },
        {
          title: 'Dental Check-up',
          date: '03 Mar 2026',
          status: 'Completed',
          doctor: 'Dr. Marco Lim',
          note: 'Oral health screening and routine cleaning. No cavities found.',
        },
      ],
    },
    kiel: {
      name: 'Kiel Salvacion',
      relation: 'Son • Dependent',
      access: 'Dependent record • Managed by a parent or guardian',
      accessType: 'dependent',
      summary: [
        { label: 'Age', value: '7 years old' },
        { label: 'Blood type', value: 'A+' },
        { label: 'Immunization', value: 'Up to date • Next booster Jan 2027', wide: true },
      ],
      visits: [
        {
          title: 'General Consultation',
          date: '15 Nov 2026',
          status: 'Completed',
          doctor: 'Dr. Vicky Dela Cruz',
          note: 'Routine pediatric check-up. Continue vitamins and return for the next scheduled booster.',
        },
      ],
    },
  };

  const RECORD_MEMBERS = [
    { id: 'katherine', label: 'Katherine (You)' },
    { id: 'luisa', label: 'Luisa (Shared)' },
    { id: 'kiel', label: 'Kiel (Dependent)' },
  ];

  const RECORD_ACCESS = {
    katherine: { text: 'Your record • Full access', shared: false },
    luisa: { text: 'Shared by Luisa • View only access', shared: true },
    kiel: { text: 'Managed by a parent or guardian', shared: false },
  };

  const RECORDS = {
    katherine: [
      {
        id: 'k-reseta',
        type: 'reseta',
        title: 'E-Reseta',
        meta: 'General Consultation • 12 Aug 2026',
        icon: 'file',
        doctor: 'Dr. Vicky Dela Cruz',
        date: '12 Aug 2026',
        ref: 'RX-2026-1187',
        medicines: [
          { name: 'Paracetamol 500 mg', dosage: '1 tablet', frequency: 'Every 6 hours as needed', duration: '3 days' },
          { name: 'Cetirizine 10 mg', dosage: '1 tablet', frequency: 'Once daily at bedtime', duration: '5 days' },
        ],
        notes: 'For headache and mild allergic rhinitis. Drink plenty of water and return if symptoms persist.',
      },
      {
        id: 'k-cert',
        type: 'certificate',
        title: 'Medical Certificate',
        meta: 'Fit to work • 15 Nov 2026',
        icon: 'id',
        doctor: 'Dr. Vicky Dela Cruz',
        date: '15 Nov 2026',
        ref: 'MC-2026-0451',
        purpose: 'Employment requirement',
        findings: 'The patient was examined at the Barangay Bayugo Health Center and was found to be in good general health with no contraindication to work.',
        remarks: 'Fit to resume regular duties effective 16 November 2026.',
      },
      {
        id: 'k-vac',
        type: 'vaccination',
        title: 'Vaccination Record',
        meta: '3 doses completed • Updated Jan 2026',
        icon: 'syringe',
      },
    ],
    luisa: [
      {
        id: 'l-reseta',
        type: 'reseta',
        title: 'E-Reseta',
        meta: 'Hypertension follow-up • 15 Nov 2026',
        icon: 'file',
        doctor: 'Dr. Vicky Dela Cruz',
        date: '15 Nov 2026',
        ref: 'RX-2026-1192',
        medicines: [
          { name: 'Amlodipine 5 mg', dosage: '1 tablet', frequency: 'Once daily in the morning', duration: '30 days' },
        ],
        notes: 'Continue low-salt diet and daily blood pressure monitoring. Return for follow-up after 30 days.',
      },
      {
        id: 'l-cert',
        type: 'certificate',
        title: 'Medical Certificate',
        meta: 'Medical clearance • 15 Nov 2026',
        icon: 'id',
        doctor: 'Dr. Vicky Dela Cruz',
        date: '15 Nov 2026',
        ref: 'MC-2026-0455',
        purpose: 'Senior citizen medical assistance',
        findings: 'The patient has controlled hypertension and is under maintenance medication.',
        remarks: 'Cleared for the requested assistance program.',
      },
      {
        id: 'l-lab',
        type: 'lab',
        title: 'Laboratory Result',
        meta: 'Lipid profile • 15 Nov 2026',
        icon: 'file',
        doctor: 'Barangay Bayugo Health Center Laboratory',
        date: '15 Nov 2026',
        ref: 'LAB-2026-0231',
        results: [
          { test: 'Total cholesterol', result: '5.1 mmol/L', range: '3.0 – 5.2 mmol/L' },
          { test: 'LDL cholesterol', result: '3.0 mmol/L', range: '0.0 – 3.4 mmol/L' },
          { test: 'HDL cholesterol', result: '1.4 mmol/L', range: '1.0 – 2.2 mmol/L' },
          { test: 'Triglycerides', result: '1.5 mmol/L', range: '0.4 – 1.7 mmol/L' },
        ],
        notes: 'Results are within the reference range. Continue current management.',
      },
    ],
    kiel: [
      {
        id: 'b-vac',
        type: 'vaccination',
        title: 'Vaccination Record',
        meta: '3 doses completed • Next booster Jan 2027',
        icon: 'syringe',
      },
      {
        id: 'b-reseta',
        type: 'reseta',
        title: 'E-Reseta',
        meta: 'Pediatric check-up • 15 Nov 2026',
        icon: 'file',
        doctor: 'Dr. Vicky Dela Cruz',
        date: '15 Nov 2026',
        ref: 'RX-2026-1204',
        medicines: [
          { name: 'Multivitamins syrup', dosage: '5 mL', frequency: 'Once daily after meals', duration: '30 days' },
        ],
        notes: 'Continue balanced diet and routine immunization schedule.',
      },
    ],
  };

  const SHEET_TITLES = {
    'add-member': { title: 'Add family member', subtitle: 'Send an invitation to link their health records.' },
    filters: { title: 'Filter notifications', subtitle: 'Choose which updates you want to see.' },
    'personal-info': { title: 'Personal information', subtitle: 'Keep your resident profile up to date.' },
    'notification-settings': { title: 'Notification settings', subtitle: 'Choose the updates you receive.' },
    privacy: { title: 'Privacy & consent', subtitle: 'Your health data, protected.' },
    help: { title: 'Help & support', subtitle: 'We are here for you.' },
    invite: { title: 'Invitation pending', subtitle: 'Lloyd Salvacion • Spouse' },
    'cancel-appointment': { title: 'Cancel appointment', subtitle: 'This cannot be undone.' },
  };

  /* ------------------------------------------------------------------ *
   *  State
   * ------------------------------------------------------------------ */

  function seedAppointment() {
    return {
      id: 'seed-consult',
      serviceId: 'general',
      service: 'General Consultation',
      patient: 'Katherine C. Salvacion',
      patientId: 'katherine',
      date: tomorrowISO(),
      time: '9:00 AM',
      status: 'Confirmed',
      ref: 'BK-2601-0042',
      symptoms: ['Headache'],
      notes: 'Follow-up for recurring headaches.',
    };
  }

  function freshState() {
    return {
      profile: { ...DEFAULT_PROFILE },
      appointments: [seedAppointment()],
      pendingMembers: [],
      customNotifications: [],
      read: [],
      settings: { reminders: true, results: true, announcements: false },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const parsed = JSON.parse(raw);
      const base = freshState();
      return {
        ...base,
        ...parsed,
        profile: { ...base.profile, ...(parsed.profile || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) },
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : base.appointments,
        pendingMembers: Array.isArray(parsed.pendingMembers) ? parsed.pendingMembers : [],
        customNotifications: Array.isArray(parsed.customNotifications) ? parsed.customNotifications : [],
        read: Array.isArray(parsed.read) ? parsed.read : [],
      };
    } catch (error) {
      console.warn('Could not read saved data, starting fresh.', error);
      return freshState();
    }
  }

  let state = loadState();

  // Keep the demo appointment current if it is opened on a later day.
  const seed = state.appointments.find((appointment) => appointment.id === 'seed-consult');
  if (seed && seed.date < todayISO()) {
    seed.date = tomorrowISO();
    seed.status = 'Confirmed';
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Could not save data.', error);
    }
  }

  const allNotifications = () => [...state.customNotifications, ...DEFAULT_NOTIFICATIONS];
  const unreadCount = () => allNotifications().filter((item) => !state.read.includes(item.id)).length;

  const displayName = () => {
    const p = state.profile;
    return `${p.first}${p.middle ? ` ${p.middle}` : ''} ${p.last}`.replace(/\s+/g, ' ').trim();
  };

  const displayListName = () => {
    const p = state.profile;
    return `${p.last}, ${p.first}${p.middle ? ` ${p.middle}` : ''}`.replace(/\s+/g, ' ').trim();
  };

  /* ------------------------------------------------------------------ *
   *  DOM references
   * ------------------------------------------------------------------ */

  const app = $('#app');
  const appMain = $('#appMain');
  const sheet = $('#sheet');
  const sheetBackdrop = $('#sheetBackdrop');
  const sheetTitle = $('#sheetTitle');
  const sheetSubtitle = $('#sheetSubtitle');
  const sheetBody = $('#sheetBody');
  const docModal = $('#docModal');
  const docTitle = $('#docTitle');
  const docBody = $('#docBody');

  /* ------------------------------------------------------------------ *
   *  Transient UI state
   * ------------------------------------------------------------------ */

  const SCREENS = [
    'home', 'notifications', 'qr', 'family', 'dependent', 'vaccination',
    'history', 'services', 'book', 'records', 'appointments', 'profile',
  ];

  const SCREEN_TITLES = {
    home: 'Home',
    notifications: 'Notifications',
    qr: 'My Health QR',
    family: 'Family Tree',
    dependent: 'Dependent Details',
    vaccination: 'Vaccination Card',
    history: 'Medical History',
    services: 'Health Services',
    book: 'Book Appointment',
    records: 'Health Records',
    appointments: 'My Appointments',
    profile: 'My Profile',
  };

  const HOME_ACTION_SCREENS = [
    'qr', 'family', 'dependent', 'vaccination', 'history',
    'records', 'appointments', 'profile', 'book',
  ];

  const FULLSCREEN_SCREENS = ['family', 'dependent', 'vaccination', 'history', 'book'];

  let currentScreen = 'home';
  let weekStart = startOfWeek(new Date());
  let selectedDate = todayISO();
  let announcementIndex = 0;
  let notifFilter = 'all';
  let unreadOnly = false;
  let recordMember = 'katherine';
  let historyMember = 'luisa';
  let apptTab = 'upcoming';
  let bookService = null;
  let bookPatient = 'katherine';
  let pendingHomeDate = null;
  let toastTimer = null;
  let lastFocused = null;

  /* ------------------------------------------------------------------ *
   *  Header / tabbar
   * ------------------------------------------------------------------ */

  function setGreeting() {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning!' : hour < 18 ? 'Good Afternoon!' : 'Good Evening!';
    $('#greeting').textContent = greeting;
  }

  function updateUnreadUI() {
    const unread = unreadCount();
    $('#tabDot').hidden = unread === 0;

    const homeMode = HOME_ACTION_SCREENS.includes(currentScreen);
    $('#headerDot').hidden = homeMode || unread === 0;
  }

  function updateHeaderAction() {
    const homeMode = HOME_ACTION_SCREENS.includes(currentScreen);
    const use = $('#headerActionUse');
    use.setAttribute('href', homeMode ? '#i-home' : '#i-bell');
    $('#headerAction').dataset.actionMode = homeMode ? 'home' : 'bell';
    $('#headerAction').setAttribute('aria-label', homeMode ? 'Go to dashboard' : 'Notifications');
    updateUnreadUI();
  }

  function updateTabbar() {
    $$('#tabbar .tabbar__btn').forEach((button) => {
      const active = button.dataset.nav === currentScreen;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    $('#fab').classList.toggle('is-active', currentScreen === 'book');
  }

  /* ------------------------------------------------------------------ *
   *  Navigation
   * ------------------------------------------------------------------ */

  function navigate(screen, options = {}) {
    if (!SCREENS.includes(screen)) screen = 'home';

    closeSheet(true);
    closeDocument(true);

    if (screen === 'home' && pendingHomeDate) {
      selectedDate = pendingHomeDate;
      weekStart = startOfWeek(parseISO(selectedDate));
      pendingHomeDate = null;
    }

    currentScreen = screen;
    $$('.screen').forEach((section) => {
      section.classList.toggle('is-active', section.dataset.screen === screen);
    });

    app.classList.toggle('is-document', FULLSCREEN_SCREENS.includes(screen));

    if (screen === 'home') {
      renderHome();
      setGreeting();
    }
    if (screen === 'notifications') renderNotifications();
    if (screen === 'qr') renderQr();
    if (screen === 'family') {
      renderFamily();
      requestAnimationFrame(() => requestAnimationFrame(drawTree));
    }
    if (screen === 'dependent') setDepTab('main');
    if (screen === 'history') renderHistory(historyMember);
    if (screen === 'services') renderServices();
    if (screen === 'book') prepareBook(options);
    if (screen === 'records') renderRecords();
    if (screen === 'appointments') renderAppointments();
    if (screen === 'profile') renderProfile();

    updateHeaderAction();
    updateTabbar();

    appMain.scrollTop = 0;
    document.title = `${SCREEN_TITLES[screen]} • BayuGo-Konsulta`;

    if (!options.fromPop && !options.initial) {
      if (location.hash !== `#${screen}`) history.pushState({ screen }, '', `#${screen}`);
    } else {
      history.replaceState({ screen }, '', `#${screen}`);
    }
  }

  /* ------------------------------------------------------------------ *
   *  Home
   * ------------------------------------------------------------------ */

  function renderHome() {
    $('#homeUserName').textContent = displayListName();
    $('#homePatientNo').textContent = PATIENT_NO;
    renderAnnouncement();
    renderCalendar();
    renderDayAppointments();
  }

  function renderAnnouncement() {
    const item = ANNOUNCEMENTS[announcementIndex];
    const card = $('#announcementCard');
    card.innerHTML = `<strong>${esc(item.title)}</strong><span>${esc(item.sub)}</span>`;
    card.setAttribute('aria-label', `Open announcement: ${item.title}`);

    $('#announcementDots').innerHTML = ANNOUNCEMENTS.map((announcement, index) => `
      <button type="button"
        class="${index === announcementIndex ? 'is-active' : ''}"
        data-announcement="${index}"
        aria-label="Show announcement ${index + 1}: ${esc(announcement.title)}"
        aria-pressed="${index === announcementIndex}"></button>
    `).join('');
  }

  function renderCalendar() {
    const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
    const first = days[0];
    const last = days[6];
    const sameMonth = first.getMonth() === last.getMonth();
    const label = sameMonth
      ? `${first.toLocaleDateString('en-PH', { month: 'long' })} ${first.getFullYear()}`
      : `${first.toLocaleDateString('en-PH', { month: 'short' })} – ${last.toLocaleDateString('en-PH', { month: 'short' })} ${last.getFullYear()}`;

    $('#calLabel').textContent = label.toUpperCase();

    const appointmentDates = new Set(
      state.appointments
        .filter((appointment) => appointment.status !== 'Cancelled')
        .map((appointment) => appointment.date),
    );

    $('#calendarStrip').innerHTML = days.map((date) => {
      const key = iso(date);
      const classes = ['cal-day'];
      if (key === selectedDate) classes.push('is-active');
      if (key === todayISO()) classes.push('is-today');
      const labelDate = date.toLocaleDateString('en-PH', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
      });
      return `
        <button class="${classes.join(' ')}" type="button" data-date="${key}"
          aria-label="${esc(labelDate)}" aria-pressed="${key === selectedDate}">
          <span class="cal-day__name">${date.toLocaleDateString('en-PH', { weekday: 'short' }).toUpperCase()}</span>
          <span class="cal-day__num">${date.getDate()}</span>
          ${appointmentDates.has(key) ? '<span class="cal-day__dot" aria-hidden="true"></span>' : ''}
        </button>
      `;
    }).join('');
  }

  function renderDayAppointments() {
    const wrap = $('#dayAppointments');
    const appointments = state.appointments
      .filter((appointment) => appointment.date === selectedDate && appointment.status !== 'Cancelled')
      .sort((a, b) => a.time.localeCompare(b.time));

    if (!appointments.length) {
      wrap.innerHTML = '<div class="empty-pill">No upcoming appointments</div>';
      return;
    }

    wrap.innerHTML = `
      <div class="appt-mini-list">
        ${appointments.map((appointment) => `
          <button class="appt-mini" type="button" data-nav="appointments">
            <span class="appt-mini__time">${esc(appointment.time)}</span>
            <span class="appt-mini__body">
              <span class="appt-mini__title">${esc(appointment.service)}</span>
              <span class="appt-mini__sub">${esc(appointment.patient)} • ${esc(appointment.status)}</span>
            </span>
            <svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg>
          </button>
        `).join('')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------ *
   *  Notifications
   * ------------------------------------------------------------------ */

  function renderNotifications() {
    $$('#notifFilters [data-filter]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.filter === notifFilter);
    });

    const items = allNotifications()
      .filter((item) => notifFilter === 'all' || item.type === notifFilter)
      .filter((item) => !unreadOnly || !state.read.includes(item.id));

    const list = $('#notifList');

    if (!items.length) {
      list.innerHTML = `
        <div class="notif-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-bell"/></svg>
          <h3>You’re all caught up</h3>
          <p>No notifications match this filter.</p>
        </div>
      `;
      updateUnreadUI();
      return;
    }

    list.innerHTML = items.map((item) => `
      <button class="notif-card ${state.read.includes(item.id) ? '' : 'is-unread'}"
        type="button" data-notification="${esc(item.id)}">
        <span class="notif-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-${item.icon}"/></svg></span>
        <span class="notif-card__content">
          <span class="notif-card__head">
            <span class="notif-card__title">${esc(item.title)}</span>
            <time>${esc(item.time)}</time>
          </span>
          <span class="notif-card__body">${esc(item.body)}</span>
        </span>
      </button>
    `).join('');

    updateUnreadUI();
  }

  function openNotification(id) {
    const item = allNotifications().find((notification) => notification.id === id);
    if (!item) return;

    if (!state.read.includes(id)) {
      state.read.push(id);
      saveState();
      renderNotifications();
    }

    let cta = { label: 'View health services', nav: 'services' };
    if (item.type === 'appointment') cta = { label: 'View my appointments', nav: 'appointments' };
    if (item.type === 'records') cta = { label: 'Open health records', nav: 'records' };
    if (item.type === 'checkin') cta = { label: 'Show my health QR', nav: 'qr' };

    openSheet('notification', {
      title: item.title,
      subtitle: item.time,
      body: `
        <div class="note note--info">
          <svg class="icon" aria-hidden="true"><use href="#i-${item.icon}"/></svg>
          <p>${esc(item.body)}</p>
        </div>
        <button class="btn btn--primary sheet-cta" type="button" data-nav="${cta.nav}">${cta.label}</button>
      `,
    });
  }

  /* ------------------------------------------------------------------ *
   *  QR
   * ------------------------------------------------------------------ */

  function renderQr() {
    const name = displayName();
    const nameEl = $('.qr-card__name');
    if (nameEl) nameEl.textContent = name;
    const noEl = $('.qr-card__no');
    if (noEl) noEl.textContent = `Patient No. ${PATIENT_NO}`;
    const img = $('.qr-card__frame img');
    if (img) img.alt = `Health QR code for ${name}`;
  }

  /* ------------------------------------------------------------------ *
   *  Family tree
   * ------------------------------------------------------------------ */

  function renderFamily() {
    const tree = $('#familyTree');
    tree.innerHTML = `
      <svg class="tree__lines" id="treeLines" aria-hidden="true"></svg>

      <div class="tree-row tree-row--single">
        <button class="tree-card" type="button" data-member="luisa" aria-label="View Luisa Salvacion’s shared records">
          <span class="tree-card__label">Mother</span>
          <span class="tree-card__name">Luisa Salvacion</span>
          <span class="tree-card__action">Records shared ›</span>
        </button>
      </div>

      <div class="tree-row">
        <button class="tree-card tree-card--you" type="button" data-member="katherine" aria-label="View your health records">
          <span class="tree-card__label">You</span>
          <span class="tree-card__name">Katherine Salvacion</span>
          <span class="tree-card__action">Your records ›</span>
        </button>
        <button class="tree-card tree-card--spouse" type="button" data-member="lloyd" aria-label="View Lloyd Salvacion’s invitation status">
          <span class="tree-card__label">Spouse</span>
          <span class="tree-card__name">Lloyd Salvacion</span>
          <span class="tree-card__action">Invitation pending ›</span>
        </button>
      </div>

      <div class="tree-row tree-row--single">
        <button class="tree-card" type="button" data-member="kiel" aria-label="View Kiel Salvacion’s dependent records">
          <span class="tree-card__label">Son</span>
          <span class="tree-card__name">Kiel Salvacion</span>
          <span class="tree-card__action">Dependent records ›</span>
        </button>
      </div>
    `;

    $('#familyMeta').textContent = state.pendingMembers.length
      ? `4 members • ${state.pendingMembers.length} pending invitation${state.pendingMembers.length > 1 ? 's' : ''}`
      : '4 members • Family Data';

    renderPendingMembers();
    requestAnimationFrame(() => requestAnimationFrame(drawTree));
  }

  function drawTree() {
    const tree = $('#familyTree');
    if (!tree || currentScreen !== 'family') return;

    const svg = $('#treeLines');
    if (!svg) return;

    const mother = tree.querySelector('[data-member="luisa"]');
    const you = tree.querySelector('[data-member="katherine"]');
    const spouse = tree.querySelector('[data-member="lloyd"]');
    const son = tree.querySelector('[data-member="kiel"]');
    if (!mother || !you || !spouse || !son) return;

    const box = tree.getBoundingClientRect();
    if (!box.width || !box.height) return;

    const rect = (element) => {
      const r = element.getBoundingClientRect();
      return {
        left: r.left - box.left,
        right: r.right - box.left,
        top: r.top - box.top,
        bottom: r.bottom - box.top,
        cx: r.left - box.left + r.width / 2,
        cy: r.top - box.top + r.height / 2,
      };
    };

    const m = rect(mother);
    const y = rect(you);
    const s = rect(spouse);
    const c = rect(son);
    const junctionX = (y.right + s.left) / 2;
    const junctionY = (y.cy + s.cy) / 2;

    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = `
      <path d="M ${m.cx} ${m.bottom} V ${junctionY}
               M ${y.right} ${junctionY} H ${s.left}
               M ${junctionX} ${junctionY} V ${c.top}"
        fill="none" stroke="#0b2d8b" stroke-width="1.5" stroke-linecap="round"/>
    `;
  }

  function renderPendingMembers() {
    const wrap = $('#pendingMembers');
    if (!wrap) return;

    if (!state.pendingMembers.length) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }

    wrap.hidden = false;
    wrap.innerHTML = `
      <h3>Pending invitations</h3>
      ${state.pendingMembers.map((member) => `
        <div class="pending-card">
          <span class="pending-card__avatar">${esc(initials(member.name))}</span>
          <div>
            <strong>${esc(member.name)}</strong>
            <small>${esc(member.relationship)} • Awaiting consent</small>
          </div>
          <span class="badge badge--blue">Pending</span>
        </div>
      `).join('')}
    `;
  }

  /* ------------------------------------------------------------------ *
   *  Dependent
   * ------------------------------------------------------------------ */

  function setDepTab(tab) {
    $$('[data-dep-tab]').forEach((button) => {
      const active = button.dataset.depTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('[data-dep-pane]').forEach((pane) => {
      const active = pane.dataset.depPane === tab;
      pane.hidden = !active;
      pane.classList.toggle('is-active', active);
    });
  }

  /* ------------------------------------------------------------------ *
   *  Medical history
   * ------------------------------------------------------------------ */

  function renderHistory(memberId) {
    const history = HISTORIES[memberId] || HISTORIES.luisa;
    historyMember = memberId in HISTORIES ? memberId : 'luisa';

    $('#historyName').textContent = history.name;
    $('#historyRelation').textContent = history.relation;

    const access = $('#historyAccess');
    access.className = `note ${history.accessType === 'own' ? 'note--success' : 'note--shared'}`;
    access.innerHTML = `
      <svg class="icon" aria-hidden="true"><use href="#i-shield-check"/></svg>
      <p>${esc(history.access)}</p>
    `;

    $('#historySummary').innerHTML = history.summary.map((item) => `
      <div class="${item.wide ? 'is-wide' : ''}">
        <dt>${esc(item.label)}</dt>
        <dd>${esc(item.value)}</dd>
      </div>
    `).join('');

    $('#historyVisitsCount').textContent = `${history.visits.length} visit${history.visits.length === 1 ? '' : 's'}`;

    $('#historyVisits').innerHTML = history.visits.map((visit) => `
      <article class="visit-card">
        <div class="visit-card__head">
          <h3>${esc(visit.title)}</h3>
          <span class="visit-card__meta">${esc(visit.date)} • ${esc(visit.status)}</span>
        </div>
        <p class="visit-card__doctor">${esc(visit.doctor)}</p>
        <p class="visit-card__note">${esc(visit.note)}</p>
      </article>
    `).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Services
   * ------------------------------------------------------------------ */

  function renderServices() {
    $('#serviceGrid').innerHTML = SERVICES.map((service) => `
      <button class="service-card" type="button" data-service="${service.id}" aria-label="Book ${esc(service.name)}">
        <svg class="icon" aria-hidden="true"><use href="#i-${service.icon}"/></svg>
        <strong>${esc(service.name)}</strong>
        <small>${esc(service.desc)}</small>
      </button>
    `).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Booking
   * ------------------------------------------------------------------ */

  function prepareBook(options = {}) {
    if (options.reset !== false) {
      resetBookForm(options.service || null);
    } else if (options.service) {
      bookService = options.service;
      renderServicePicker();
    }

    $('#bookFormWrap').hidden = false;
    $('#bookSuccess').hidden = true;

    const dateInput = $('#bookDate');
    dateInput.min = todayISO();
    if (!dateInput.value || dateInput.value < todayISO()) dateInput.value = tomorrowISO();

    renderServicePicker();
    renderPatientPicker();
  }

  function resetBookForm(serviceId = null) {
    const form = $('#bookForm');
    form.reset();
    bookService = serviceId;
    bookPatient = 'katherine';
    $$('[data-error]', form).forEach((error) => { error.textContent = ''; });
    $('#bookDate').value = tomorrowISO();
    $('#bookTime').value = '9:00 AM';
    $('#bookFormWrap').hidden = false;
    $('#bookSuccess').hidden = true;
  }

  function renderServicePicker() {
    const wrap = $('#servicePicker');
    if (!wrap) return;
    wrap.innerHTML = SERVICES.map((service) => `
      <button class="service-option ${bookService === service.id ? 'is-active' : ''}"
        type="button" data-pick-service="${service.id}"
        aria-pressed="${bookService === service.id}">
        <svg class="icon" aria-hidden="true"><use href="#i-${service.icon}"/></svg>
        <span>${esc(service.name)}</span>
      </button>
    `).join('');
  }

  function renderPatientPicker() {
    const wrap = $('#patientPicker');
    if (!wrap) return;
    const patients = [
      { id: 'katherine', label: 'Katherine (You)' },
      { id: 'kiel', label: 'Kiel (Dependent)' },
    ];
    wrap.innerHTML = patients.map((patient) => `
      <button class="patient-option ${bookPatient === patient.id ? 'is-active' : ''}"
        type="button" data-pick-patient="${patient.id}"
        aria-pressed="${bookPatient === patient.id}">
        <svg class="icon" aria-hidden="true"><use href="#i-user"/></svg>
        <span>${esc(patient.label)}</span>
      </button>
    `).join('');
  }

  function handleBookSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const date = $('#bookDate').value;
    const time = $('#bookTime').value;
    const consent = $('#bookConsent').checked;
    const notes = $('#bookNotes').value.trim();
    const symptoms = $$('input[name="symptom"]:checked').map((input) => input.value);
    const errors = {
      service: $('[data-error="service"]', form),
      form: $('[data-error="form"]', form),
    };

    errors.service.textContent = '';
    errors.form.textContent = '';

    if (!bookService) {
      errors.service.textContent = 'Please choose the health service you need.';
      return;
    }

    if (!date || date < todayISO()) {
      errors.form.textContent = 'Please choose today or a future date.';
      return;
    }

    if (!time) {
      errors.form.textContent = 'Please choose a time slot.';
      return;
    }

    if (!consent) {
      errors.form.textContent = 'Please give your consent to process your health information.';
      return;
    }

    const duplicate = state.appointments.find((appointment) => (
      appointment.status !== 'Cancelled'
      && appointment.date === date
      && appointment.time === time
      && appointment.patientId === bookPatient
    ));

    if (duplicate) {
      errors.form.textContent = 'There is already an appointment for this patient at that time.';
      return;
    }

    const service = SERVICES.find((item) => item.id === bookService);
    const patient = bookPatient === 'kiel'
      ? { id: 'kiel', name: 'Kiel Salvacion' }
      : { id: 'katherine', name: displayName() };

    const appointment = {
      id: `appt-${Date.now()}`,
      serviceId: service.id,
      service: service.name,
      patient: patient.name,
      patientId: patient.id,
      date,
      time,
      status: 'Confirmed',
      ref: `BK-${String(new Date().getFullYear()).slice(-2)}${pad(new Date().getMonth() + 1)}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      symptoms,
      notes,
    };

    state.appointments.push(appointment);
    state.customNotifications.unshift({
      id: `notif-${appointment.id}`,
      type: 'appointment',
      title: 'Appointment confirmed',
      body: `Your ${service.name} is scheduled on ${fmtLong(date)} at ${time}.`,
      time: 'Just now',
      icon: 'bell',
    });
    saveState();

    renderBookSuccess(appointment);
    renderAppointments();
    renderProfile();
    updateUnreadUI();
    showToast('Appointment confirmed. See you at the health center!');
  }

  function renderBookSuccess(appointment) {
    $('#successService').textContent = appointment.service;
    $('#successPatient').textContent = appointment.patient;
    $('#successSchedule').textContent = `${fmtLong(appointment.date)} • ${appointment.time}`;
    $('#successRef').textContent = appointment.ref;
    $('#successQr').src = appointment.patientId === 'kiel' ? 'assets/qr-kiel.svg' : 'assets/qr-katherine.svg';
    $('#successQr').alt = `Health check-in QR code for ${appointment.patient}`;

    $('#bookFormWrap').hidden = true;
    $('#bookSuccess').hidden = false;
    appMain.scrollTop = 0;
    pendingHomeDate = appointment.date;
  }

  /* ------------------------------------------------------------------ *
   *  Appointments
   * ------------------------------------------------------------------ */

  function setApptTab(tab) {
    apptTab = tab;
    $$('[data-appt-tab]').forEach((button) => {
      const active = button.dataset.apptTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    renderAppointments();
  }

  function renderAppointments() {
    const today = todayISO();
    const list = $('#apptList');
    if (!list) return;

    $$('[data-appt-tab]').forEach((button) => {
      const active = button.dataset.apptTab === apptTab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });

    let appointments = state.appointments.slice();

    if (apptTab === 'upcoming') {
      appointments = appointments
        .filter((appointment) => appointment.status !== 'Cancelled' && appointment.date >= today)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    } else {
      appointments = appointments
        .filter((appointment) => appointment.status === 'Cancelled' || appointment.date < today)
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    }

    if (!appointments.length) {
      list.innerHTML = `
        <div class="empty-state">
          <svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>
          <h3>${apptTab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments yet'}</h3>
          <p>${apptTab === 'upcoming' ? 'Book a consultation and your schedule will appear here.' : 'Completed and cancelled visits will appear here.'}</p>
        </div>
      `;
      return;
    }

    list.innerHTML = appointments.map((appointment) => {
      const isPast = appointment.date < today;
      const status = appointment.status === 'Cancelled' ? 'Cancelled' : isPast ? 'Completed' : appointment.status;
      const badgeClass = status === 'Cancelled' ? 'badge--red' : status === 'Completed' ? 'badge--blue' : 'badge--green';
      const canCancel = apptTab === 'upcoming' && appointment.status !== 'Cancelled';

      return `
        <article class="appt-card">
          <div class="appt-card__top">
            <h3>${esc(appointment.service)}</h3>
            <span class="badge ${badgeClass}">${esc(status)}</span>
          </div>
          <p class="appt-card__date">
            <svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>
            ${esc(relativeDate(appointment.date))} • ${esc(appointment.time)}
          </p>
          <p class="appt-card__patient">${esc(appointment.patient)}</p>
          <p class="appt-card__ref">Reference: ${esc(appointment.ref)}</p>
          ${canCancel ? `
            <div class="appt-card__actions">
              <button class="btn btn--ghost" type="button" data-nav="qr">Show QR</button>
              <button class="btn btn--danger" type="button" data-action="cancel-appointment" data-id="${esc(appointment.id)}">Cancel</button>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  function cancelAppointment(id) {
    const appointment = state.appointments.find((item) => item.id === id);
    if (!appointment) return;

    appointment.status = 'Cancelled';
    saveState();
    closeSheet(true);
    renderAppointments();
    renderHome();
    updateUnreadUI();
    showToast('Appointment cancelled.');
  }

  /* ------------------------------------------------------------------ *
   *  Health records
   * ------------------------------------------------------------------ */

  function renderRecords() {
    const chips = $('#recordMembers');
    if (chips) {
      chips.innerHTML = RECORD_MEMBERS.map((member) => `
        <button class="chip ${recordMember === member.id ? 'is-active' : ''}" type="button"
          data-record-member="${member.id}" aria-pressed="${recordMember === member.id}">
          ${esc(member.label)}
        </button>
      `).join('');
    }

    const access = RECORD_ACCESS[recordMember] || RECORD_ACCESS.katherine;
    const records = RECORDS[recordMember] || [];
    const list = $('#recordList');
    if (!list) return;

    list.innerHTML = `
      <p class="record-access">
        <svg class="icon" aria-hidden="true"><use href="#i-shield-check"/></svg>
        ${esc(access.text)}
      </p>
      ${records.map((record) => `
        <button class="record-card" type="button" data-record="${esc(record.id)}">
          <span class="record-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-${record.icon}"/></svg></span>
          <span>
            <h3>${esc(record.title)}</h3>
            <p>${esc(record.meta)}</p>
          </span>
          <svg class="icon record-card__chevron" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
      `).join('')}
    `;
  }

  function openRecord(id) {
    const records = RECORDS[recordMember] || [];
    const record = records.find((item) => item.id === id);
    if (!record) return;

    if (record.type === 'vaccination') {
      navigate('vaccination');
      return;
    }

    const member = HISTORIES[recordMember];
    const memberName = member ? member.name : displayName();

    let content = '';
    if (record.type === 'reseta') {
      content = `
        <h4>Prescription</h4>
        <table>
          <thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr></thead>
          <tbody>
            ${record.medicines.map((medicine) => `
              <tr>
                <td>${esc(medicine.name)}</td>
                <td>${esc(medicine.dosage)}</td>
                <td>${esc(medicine.frequency)}</td>
                <td>${esc(medicine.duration)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <h4>Notes</h4>
        <p class="sheet-text">${esc(record.notes)}</p>
      `;
    } else if (record.type === 'certificate') {
      content = `
        <h4>Certification</h4>
        <p class="sheet-text">This is to certify that <strong>${esc(memberName)}</strong> was examined at the Barangay Bayugo Health Center on ${esc(record.date)}.</p>
        <p class="sheet-text">${esc(record.findings)}</p>
        <h4>Remarks</h4>
        <p class="sheet-text">${esc(record.remarks)}</p>
        <p class="sheet-text">Issued for: <strong>${esc(record.purpose)}</strong></p>
      `;
    } else if (record.type === 'lab') {
      content = `
        <h4>Laboratory results</h4>
        <table>
          <thead><tr><th>Test</th><th>Result</th><th>Reference range</th></tr></thead>
          <tbody>
            ${record.results.map((result) => `
              <tr>
                <td>${esc(result.test)}</td>
                <td>${esc(result.result)}</td>
                <td>${esc(result.range)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <h4>Notes</h4>
        <p class="sheet-text">${esc(record.notes)}</p>
      `;
    }

    docTitle.textContent = record.title;
    docBody.innerHTML = `
      <div class="doc-head">
        <img src="assets/logo.png" alt="" width="42" height="42">
        <div>
          <h3>BARANGAY BAYUGO HEALTH CENTER</h3>
          <p>BayuGo-Konsulta • Electronic Health Record</p>
        </div>
      </div>
      <h2 class="doc-title">${esc(record.title)}</h2>
      <div class="doc-meta">
        <div><span>Patient</span><strong>${esc(memberName)}</strong></div>
        <div><span>Date</span><strong>${esc(record.date)}</strong></div>
        <div><span>Attending provider</span><strong>${esc(record.doctor)}</strong></div>
        <div><span>Reference</span><strong>${esc(record.ref)}</strong></div>
      </div>
      ${content}
      <div class="doc-sign">
        <div>
          <strong>${esc(record.doctor)}</strong>
          Licensed physician / health worker
        </div>
      </div>
      <p class="doc-note">This document was generated electronically by BayuGo-Konsulta. Verify authenticity with the Barangay Bayugo Health Center.</p>
    `;

    openDocument();
  }

  /* ------------------------------------------------------------------ *
   *  Profile
   * ------------------------------------------------------------------ */

  function renderProfile() {
    const name = displayName();
    $('#profileName').textContent = name;

    const avatar = $('.profile-card .avatar');
    if (avatar) avatar.textContent = initials(name);

    $('#statFamily').textContent = String(4 + state.pendingMembers.length);
    $('#statRecords').textContent = String((RECORDS.katherine || []).length);
    $('#statAppointments').textContent = String(
      state.appointments.filter((appointment) => appointment.status !== 'Cancelled').length,
    );

    const homeAvatar = $('.health-id__avatar');
    if (homeAvatar) homeAvatar.setAttribute('aria-label', `${name} profile`);
  }

  /* ------------------------------------------------------------------ *
   *  Sheets
   * ------------------------------------------------------------------ */

  function sheetContent(type, payload = {}) {
    if (type === 'notification') {
      return {
        title: payload.title || 'Notification',
        subtitle: payload.subtitle || '',
        body: payload.body || '',
      };
    }

    if (type === 'announcement') {
      const item = ANNOUNCEMENTS[payload.index] || ANNOUNCEMENTS[0];
      return {
        title: item.title,
        subtitle: item.sub,
        body: `
          <p class="sheet-text">${esc(item.body)}</p>
          <div class="sheet-kv">
            <div>
              <svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>
              <div><strong>${esc(item.when)}</strong><small>${esc(item.where)}</small></div>
            </div>
          </div>
          <button class="btn btn--primary sheet-cta" type="button"
            ${item.service ? `data-nav="book" data-service="${item.service}"` : 'data-nav="services"'}>
            ${esc(item.cta)}
          </button>
        `,
      };
    }

    if (type === 'add-member') {
      return {
        ...SHEET_TITLES['add-member'],
        body: `
          <form class="sheet-form" data-form="add-member" novalidate>
            <label class="field">
              <span>Full name</span>
              <input name="name" type="text" autocomplete="name" placeholder="e.g. Maria Salvacion" required>
            </label>
            <div class="field-row">
              <label class="field">
                <span>Relationship</span>
                <select name="relationship">
                  <option>Mother</option>
                  <option>Father</option>
                  <option>Spouse</option>
                  <option>Son</option>
                  <option>Daughter</option>
                  <option>Guardian</option>
                  <option>Other</option>
                </select>
              </label>
              <label class="field">
                <span>Date of birth</span>
                <input name="birthdate" type="date" max="${todayISO()}">
              </label>
            </div>
            <label class="consent">
              <input type="checkbox" name="consent" required>
              <span>I confirm this person has consented to share their health records with me.</span>
            </label>
            <p class="field-error" data-error="member"></p>
            <div class="sheet-actions">
              <button class="btn btn--ghost" type="button" data-close-sheet>Cancel</button>
              <button class="btn btn--primary" type="submit">Send invitation</button>
            </div>
          </form>
        `,
      };
    }

    if (type === 'filters') {
      return {
        ...SHEET_TITLES.filters,
        body: `
          <div class="toggle-row">
            <div>
              <strong>Unread only</strong>
              <small>Show only notifications you haven’t opened</small>
            </div>
            <label class="switch">
              <input type="checkbox" id="unreadOnly" ${unreadOnly ? 'checked' : ''}>
              <span></span>
            </label>
          </div>
          <div class="sheet-actions" style="margin-top:12px">
            <button class="btn btn--ghost" type="button" data-action="mark-all-read">Mark all as read</button>
            <button class="btn btn--primary" type="button" data-close-sheet>Done</button>
          </div>
        `,
      };
    }

    if (type === 'personal-info') {
      const p = state.profile;
      return {
        ...SHEET_TITLES['personal-info'],
        body: `
          <form class="sheet-form" data-form="personal-info" novalidate>
            <div class="field-row">
              <label class="field"><span>First name</span><input name="first" value="${esc(p.first)}" required></label>
              <label class="field"><span>Middle name</span><input name="middle" value="${esc(p.middle)}"></label>
            </div>
            <label class="field"><span>Last name</span><input name="last" value="${esc(p.last)}" required></label>
            <div class="field-row">
              <label class="field"><span>Birthdate</span><input name="birthdate" type="date" value="${esc(p.birthdate)}"></label>
              <label class="field">
                <span>Sex</span>
                <select name="sex">
                  <option ${p.sex === 'Female' ? 'selected' : ''}>Female</option>
                  <option ${p.sex === 'Male' ? 'selected' : ''}>Male</option>
                </select>
              </label>
            </div>
            <label class="field"><span>Mobile number</span><input name="phone" type="tel" value="${esc(p.phone)}"></label>
            <label class="field"><span>Email address</span><input name="email" type="email" value="${esc(p.email)}"></label>
            <label class="field"><span>Address</span><input name="address" value="${esc(p.address)}"></label>
            <p class="field-error" data-error="profile"></p>
            <button class="btn btn--primary" type="submit">Save changes</button>
          </form>
        `,
      };
    }

    if (type === 'notification-settings') {
      const s = state.settings;
      return {
        ...SHEET_TITLES['notification-settings'],
        body: `
          <div class="toggle-row">
            <div><strong>Appointment reminders</strong><small>Get a reminder the day before your visit</small></div>
            <label class="switch"><input type="checkbox" data-setting="reminders" ${s.reminders ? 'checked' : ''}><span></span></label>
          </div>
          <div class="toggle-row">
            <div><strong>Results &amp; documents</strong><small>E-Reseta, certificates and lab results</small></div>
            <label class="switch"><input type="checkbox" data-setting="results" ${s.results ? 'checked' : ''}><span></span></label>
          </div>
          <div class="toggle-row">
            <div><strong>Barangay announcements</strong><small>Vaccination drives and health programs</small></div>
            <label class="switch"><input type="checkbox" data-setting="announcements" ${s.announcements ? 'checked' : ''}><span></span></label>
          </div>
          <p class="field-help" style="margin-top:10px">Critical appointment updates are always sent for your safety.</p>
        `,
      };
    }

    if (type === 'privacy') {
      return {
        ...SHEET_TITLES.privacy,
        body: `
          <p class="sheet-text">Your health information is protected under the <strong>Data Privacy Act of 2012 (RA 10173)</strong>. BayuGo-Konsulta only shares your records with authorized health workers and the family members you approve.</p>
          <ul class="sheet-list">
            <li>You control which family members can view your records.</li>
            <li>Dependent records are managed by a parent or guardian.</li>
            <li>Every access is logged for your protection.</li>
            <li>You may request a copy or correction of your data at any time.</li>
          </ul>
          <button class="btn btn--ghost sheet-cta" type="button" data-action="download-data">
            <svg class="icon" aria-hidden="true"><use href="#i-download"/></svg>
            Download my data
          </button>
        `,
      };
    }

    if (type === 'help') {
      return {
        ...SHEET_TITLES.help,
        body: `
          <div class="sheet-kv">
            <div>
              <svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg>
              <div><strong>+63 917 555 1234</strong><small>Health center hotline</small></div>
            </div>
            <div>
              <svg class="icon" aria-hidden="true"><use href="#i-pin"/></svg>
              <div><strong>Barangay Bayugo Health Center</strong><small>Meycauayan, Bulacan</small></div>
            </div>
            <div>
              <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
              <div><strong>Mon–Fri • 8:00 AM – 5:00 PM</strong><small>Walk-ins welcome</small></div>
            </div>
          </div>
          <a class="btn btn--primary sheet-cta" href="tel:+639175551234">
            <svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg>
            Call health center
          </a>
        `,
      };
    }

    if (type === 'invite') {
      return {
        ...SHEET_TITLES.invite,
        body: `
          <p class="sheet-text">Lloyd Salvacion has not accepted your family invitation yet. Once accepted, you can choose which records to share with each other.</p>
          <button class="btn btn--primary sheet-cta" type="button" data-action="invite-resend">Resend invitation</button>
        `,
      };
    }

    if (type === 'cancel-appointment') {
      const appointment = state.appointments.find((item) => item.id === payload.id);
      if (!appointment) return null;
      return {
        ...SHEET_TITLES['cancel-appointment'],
        body: `
          <p class="sheet-text">Cancel your <strong>${esc(appointment.service)}</strong> on <strong>${esc(relativeDate(appointment.date))} at ${esc(appointment.time)}</strong>?</p>
          <div class="sheet-actions">
            <button class="btn btn--ghost" type="button" data-close-sheet>Keep appointment</button>
            <button class="btn btn--danger" type="button" data-action="confirm-cancel" data-id="${esc(appointment.id)}">Cancel appointment</button>
          </div>
        `,
      };
    }

    return null;
  }

  function openSheet(type, payload = {}) {
    const content = sheetContent(type, payload);
    if (!content) return;

    sheetTitle.textContent = content.title;
    sheetSubtitle.textContent = content.subtitle || '';
    sheetSubtitle.hidden = !content.subtitle;
    sheetBody.innerHTML = content.body;

    lastFocused = document.activeElement;
    sheet.hidden = false;
    sheetBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      sheet.classList.add('is-open');
      sheetBackdrop.classList.add('is-open');
      sheet.setAttribute('tabindex', '-1');
      sheet.focus({ preventScroll: true });
    });
  }

  function closeSheet(immediate = false) {
    if (sheet.hidden) return;

    sheet.classList.remove('is-open');
    sheetBackdrop.classList.remove('is-open');

    if (immediate) {
      sheet.hidden = true;
      sheetBackdrop.hidden = true;
      document.body.style.overflow = '';
      return;
    }

    setTimeout(() => {
      if (!sheet.classList.contains('is-open')) {
        sheet.hidden = true;
        sheetBackdrop.hidden = true;
        document.body.style.overflow = '';
      }
    }, 300);

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
      lastFocused = null;
    }
  }

  function openDocument() {
    docModal.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      docModal.querySelector('.icon-btn[data-close-doc]').focus({ preventScroll: true });
    });
  }

  function closeDocument(immediate = false) {
    if (docModal.hidden) return;
    docModal.hidden = true;
    document.body.style.overflow = '';
  }

  /* ------------------------------------------------------------------ *
   *  Actions
   * ------------------------------------------------------------------ */

  function markAllRead() {
    state.read = allNotifications().map((notification) => notification.id);
    unreadOnly = false;
    saveState();
    closeSheet(true);
    renderNotifications();
    updateUnreadUI();
    showToast('All notifications marked as read.');
  }

  function downloadData() {
    const payload = {
      profile: state.profile,
      appointments: state.appointments,
      family: state.pendingMembers,
      settings: state.settings,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bayugo-konsulta-data.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Your data download has started.');
  }

  function printCertificate() {
    document.body.classList.add('cert-print');
    const cleanup = () => {
      document.body.classList.remove('cert-print');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
    setTimeout(cleanup, 4000);
  }

  function printDocument() {
    document.body.classList.add('doc-print');
    const cleanup = () => {
      document.body.classList.remove('doc-print');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
    setTimeout(cleanup, 4000);
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-show'), 2800);
  }

  function handleAction(action, element) {
    switch (action) {
      case 'notif-filters':
        openSheet('filters');
        break;
      case 'mark-all-read':
        markAllRead();
        break;
      case 'cancel-appointment':
        openSheet('cancel-appointment', { id: element.dataset.id });
        break;
      case 'confirm-cancel':
        cancelAppointment(element.dataset.id);
        break;
      case 'invite-resend':
        closeSheet(true);
        showToast('Invitation resent to Lloyd Salvacion.');
        break;
      case 'print-cert':
        printCertificate();
        break;
      case 'print-doc':
        printDocument();
        break;
      case 'download-data':
        downloadData();
        break;
      default:
        break;
    }
  }

  /* ------------------------------------------------------------------ *
   *  Events
   * ------------------------------------------------------------------ */

  document.addEventListener('click', (event) => {
    const closeSheetButton = event.target.closest('[data-close-sheet]');
    if (closeSheetButton) {
      closeSheet();
      return;
    }

    const closeDocButton = event.target.closest('[data-close-doc]');
    if (closeDocButton) {
      closeDocument();
      return;
    }

    const navElement = event.target.closest('[data-nav]');
    if (navElement) {
      event.preventDefault();
      navigate(navElement.dataset.nav, { service: navElement.dataset.service });
      return;
    }

    const sheetElement = event.target.closest('[data-sheet]');
    if (sheetElement) {
      openSheet(sheetElement.dataset.sheet);
      return;
    }

    const actionElement = event.target.closest('[data-action]');
    if (actionElement) {
      handleAction(actionElement.dataset.action, actionElement);
      return;
    }

    const filterChip = event.target.closest('[data-filter]');
    if (filterChip) {
      notifFilter = filterChip.dataset.filter;
      renderNotifications();
      return;
    }

    const dot = event.target.closest('[data-announcement]');
    if (dot) {
      announcementIndex = Number(dot.dataset.announcement);
      renderAnnouncement();
      return;
    }

    const dateButton = event.target.closest('[data-date]');
    if (dateButton) {
      selectedDate = dateButton.dataset.date;
      renderCalendar();
      renderDayAppointments();
      return;
    }

    const depTab = event.target.closest('[data-dep-tab]');
    if (depTab) {
      setDepTab(depTab.dataset.depTab);
      return;
    }

    const apptTabButton = event.target.closest('[data-appt-tab]');
    if (apptTabButton) {
      setApptTab(apptTabButton.dataset.apptTab);
      return;
    }

    const member = event.target.closest('[data-member]');
    if (member) {
      const id = member.dataset.member;
      if (id === 'luisa') navigate('history', { member: 'luisa' });
      else if (id === 'katherine') navigate('history', { member: 'katherine' });
      else if (id === 'kiel') navigate('dependent');
      else if (id === 'lloyd') openSheet('invite');
      return;
    }

    const pickService = event.target.closest('[data-pick-service]');
    if (pickService) {
      bookService = pickService.dataset.pickService;
      renderServicePicker();
      return;
    }

    const pickPatient = event.target.closest('[data-pick-patient]');
    if (pickPatient) {
      bookPatient = pickPatient.dataset.pickPatient;
      renderPatientPicker();
      return;
    }

    const serviceCard = event.target.closest('[data-service]');
    if (serviceCard) {
      navigate('book', { service: serviceCard.dataset.service });
      return;
    }

    const recordMemberChip = event.target.closest('[data-record-member]');
    if (recordMemberChip) {
      recordMember = recordMemberChip.dataset.recordMember;
      renderRecords();
      return;
    }

    const recordCard = event.target.closest('[data-record]');
    if (recordCard) {
      openRecord(recordCard.dataset.record);
      return;
    }

    const notificationCard = event.target.closest('[data-notification]');
    if (notificationCard) {
      openNotification(notificationCard.dataset.notification);
    }
  });

  $('#announcementCard').addEventListener('click', () => {
    openSheet('announcement', { index: announcementIndex });
  });

  $('#headerAction').addEventListener('click', () => {
    if ($('#headerAction').dataset.actionMode === 'home') navigate('home');
    else navigate('notifications');
  });

  $('#calPrev').addEventListener('click', () => {
    weekStart = addDays(weekStart, -7);
    selectedDate = iso(weekStart);
    renderCalendar();
    renderDayAppointments();
  });

  $('#calNext').addEventListener('click', () => {
    weekStart = addDays(weekStart, 7);
    selectedDate = iso(weekStart);
    renderCalendar();
    renderDayAppointments();
  });

  $('#bookForm').addEventListener('submit', handleBookSubmit);

  sheetBody.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();

    if (form.dataset.form === 'add-member') {
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const relationship = String(data.get('relationship') || 'Family');
      const birthdate = String(data.get('birthdate') || '');
      const consent = data.get('consent');
      const error = $('[data-error="member"]', form);

      if (name.length < 3) {
        error.textContent = 'Please enter the family member’s full name.';
        return;
      }

      if (!consent) {
        error.textContent = 'Please confirm that they consent to share their records.';
        return;
      }

      state.pendingMembers.push({
        id: `pending-${Date.now()}`,
        name,
        relationship,
        birthdate,
      });
      saveState();
      renderPendingMembers();
      renderFamily();
      closeSheet();
      showToast(`Invitation sent to ${name}.`);
      return;
    }

    if (form.dataset.form === 'personal-info') {
      const data = new FormData(form);
      const first = String(data.get('first') || '').trim();
      const last = String(data.get('last') || '').trim();
      const error = $('[data-error="profile"]', form);

      if (!first || !last) {
        error.textContent = 'First and last name are required.';
        return;
      }

      state.profile = {
        ...state.profile,
        first,
        middle: String(data.get('middle') || '').trim(),
        last,
        birthdate: String(data.get('birthdate') || ''),
        sex: String(data.get('sex') || 'Female'),
        phone: String(data.get('phone') || '').trim(),
        email: String(data.get('email') || '').trim(),
        address: String(data.get('address') || '').trim(),
      };
      saveState();
      closeSheet();
      renderHome();
      renderProfile();
      renderQr();
      showToast('Personal information updated.');
    }
  });

  sheetBody.addEventListener('change', (event) => {
    const setting = event.target.closest('[data-setting]');
    if (setting) {
      state.settings[setting.dataset.setting] = setting.checked;
      saveState();
      showToast('Notification preferences updated.');
      return;
    }

    if (event.target.id === 'unreadOnly') {
      unreadOnly = event.target.checked;
      renderNotifications();
    }
  });

  sheetBackdrop.addEventListener('click', () => closeSheet());

  docModal.querySelector('.modal__backdrop').addEventListener('click', () => closeDocument());

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!docModal.hidden) closeDocument();
    else if (!sheet.hidden) closeSheet();
  });

  window.addEventListener('resize', debounce(drawTree, 120));

  window.addEventListener('popstate', (event) => {
    const screen = (event.state && event.state.screen) || location.hash.replace('#', '') || 'home';
    navigate(SCREENS.includes(screen) ? screen : 'home', { fromPop: true });
  });

  /* ------------------------------------------------------------------ *
   *  Boot
   * ------------------------------------------------------------------ */

  function init() {
    setGreeting();

    const dateInput = $('#bookDate');
    dateInput.min = todayISO();
    dateInput.value = tomorrowISO();

    renderHome();
    renderFamily();
    renderNotifications();
    renderServices();
    renderRecords();
    renderAppointments();
    renderProfile();
    renderServicePicker();
    renderPatientPicker();

    const initial = location.hash.replace('#', '');
    navigate(SCREENS.includes(initial) ? initial : 'home', { initial: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (currentScreen === 'family') drawTree();
      });
    }

    // Rotate announcements while the dashboard is visible.
    setInterval(() => {
      if (currentScreen !== 'home' || !sheet.hidden || !docModal.hidden) return;
      announcementIndex = (announcementIndex + 1) % ANNOUNCEMENTS.length;
      renderAnnouncement();
    }, 7000);
  }

  init();
})();
