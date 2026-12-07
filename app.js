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

  /* Show / hide password toggles */
  const PW_EYE = '<svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>';
  const PW_EYE_OFF = '<svg class="icon" aria-hidden="true"><use href="#i-eye-off"/></svg>';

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
    button.setAttribute('aria-label', passwordToggleLabel(input, false));
    button.innerHTML = PW_EYE;
    wrap.appendChild(button);
  }

  function enhancePasswordFields(root = document) {
    $$('input[type="password"]', root).forEach(enhancePasswordInput);
  }

  function passwordToggleLabel(input, reveal) {
    const isPin = input.inputMode === 'numeric' || /pin/i.test(input.name);
    return `${reveal ? 'Hide' : 'Show'} ${isPin ? 'PIN' : 'password'}`;
  }

  function togglePasswordVisibility(button) {
    const input = button.parentElement.querySelector('input');
    if (!input) return;
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(reveal));
    button.setAttribute('aria-label', passwordToggleLabel(input, reveal));
    button.innerHTML = reveal ? PW_EYE_OFF : PW_EYE;
  }

  const splitFullName = (value) => {
    const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return { first: '', middle: '', last: '' };
    if (parts.length === 1) return { first: parts[0], middle: '', last: '' };
    if (parts.length === 2) return { first: parts[0], middle: '', last: parts[1] };
    return {
      first: parts[0],
      middle: parts.slice(1, -1).join(' '),
      last: parts[parts.length - 1],
    };
  };

  const ageFromBirthdate = (value) => {
    if (!value) return '';
    const birth = parseISO(value);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday = today.getMonth() < birth.getMonth()
      || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (beforeBirthday) age -= 1;
    return age >= 0 ? String(age) : '';
  };

  const slug = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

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

  const SERVICE_FLOWS = {
    general: {
      tagline: 'Tell us how you’re feeling.',
      step2: 'YOUR SYMPTOMS',
      fields: [
        {
          type: 'checks',
          name: 'symptoms',
          label: 'Symptoms experiencing',
          options: ['Fever', 'Cough', 'Colds', 'Headache', 'Body pain', 'Stomach pain', 'Dizziness', 'Others'],
        },
        { type: 'date', name: 'onsetDate', label: 'When did it start?' },
        {
          type: 'select',
          name: 'medicalHistory',
          label: 'Any medical history?',
          options: ['None', 'Asthma', 'Diabetes', 'Hypertension', 'Drug/Food Allergies', 'Heart disease', 'Other'],
        },
      ],
    },
    maternal: {
      tagline: 'Support for you and your baby.',
      step2: 'YOUR HEALTH',
      fields: [
        { type: 'date', name: 'lmp', label: 'First day of last menstrual period (LMP)' },
        {
          type: 'radio',
          name: 'firstPrenatal',
          label: 'Is this your first prenatal visit?',
          options: ['Yes', 'No'],
        },
        {
          type: 'radio',
          name: 'prenatalVitamins',
          label: 'Are you currently taking prenatal vitamins?',
          options: ['Yes', 'No'],
        },
        {
          type: 'radio',
          name: 'dangerSigns',
          label: 'Are you experiencing vaginal bleeding, severe headache, blurred vision, or swelling?',
          options: ['Yes', 'No'],
        },
      ],
    },
    vaccines: {
      tagline: 'A little preparation for your next dose.',
      step2: 'VACCINATION DETAILS',
      fields: [
        {
          type: 'select',
          name: 'vaccineType',
          label: 'What type of vaccination?',
          options: ['BCG', 'Hepatitis B', 'Pentavalent', 'OPV', 'Measles-Rubella (MR)', 'HPV', 'Influenza', 'COVID-19', 'Booster'],
        },
        {
          type: 'radio',
          name: 'activeIllness',
          label: 'Any fever, cough, colds, or active illness today?',
          options: ['Yes', 'No'],
        },
        {
          type: 'radio',
          name: 'vaccineAllergy',
          label: 'Any allergic reactions to previous vaccines?',
          options: ['Yes', 'No'],
        },
        {
          type: 'radio',
          name: 'doseNumber',
          label: 'What dose number is the patient going to take?',
          options: ['1st', '2nd', 'Booster'],
        },
      ],
    },
    'family-planning': {
      tagline: 'Care that supports your choices.',
      step2: 'YOUR HEALTH',
      fields: [
        {
          type: 'radio',
          name: 'contraceptives',
          label: 'Currently using contraceptives?',
          options: ['Yes', 'No'],
        },
        { type: 'date', name: 'lmp', label: 'First day of your last menstrual period' },
        {
          type: 'radio',
          name: 'breastfeeding',
          label: 'Currently breastfeeding a baby under 6 months old?',
          options: ['Yes', 'No'],
        },
        {
          type: 'radio',
          name: 'healthHistory',
          label: 'Have a history of high blood pressure, migraines, or smoking?',
          options: ['Yes', 'No'],
        },
      ],
    },
    maintenance: {
      tagline: 'Keep your ongoing care on track.',
      step2: 'MEDICAL DETAILS',
      fields: [
        { type: 'text', name: 'medicine', label: 'Name of maintenance medicine', placeholder: 'Enter medicine name' },
        { type: 'text', name: 'dosage', label: 'Dosage', placeholder: 'e.g. 5 mg' },
        {
          type: 'select',
          name: 'frequency',
          label: 'Frequency',
          options: ['Once daily', 'Twice daily', 'Every 8 hours', 'Every 12 hours', 'As needed'],
        },
        { type: 'number', name: 'supply', label: 'How many do you have left?', placeholder: 'Enter number' },
        { type: 'date', name: 'lastBP', label: 'When was your blood pressure last checked?' },
        {
          type: 'radio',
          name: 'redFlags',
          label: 'Experiencing dizziness, chest pain, shortness of breath, blurred vision, or numbness?',
          options: ['Yes', 'No'],
        },
      ],
    },
    dental: {
      tagline: 'Let’s get ready for your dental visit.',
      step2: 'YOUR DENTAL HEALTH',
      fields: [
        {
          type: 'select',
          name: 'reason',
          label: 'Reason for visit',
          options: ['Routine Check-up', 'Cleaning', 'Toothache', 'Swelling', 'Tooth Extraction', 'Other'],
        },
        {
          type: 'radio',
          name: 'conditions',
          label: 'Do you have any conditions like high blood pressure, diabetes, or a bleeding disorder?',
          options: ['Yes', 'No'],
        },
        { type: 'radio', name: 'antibiotics', label: 'Taking antibiotics?', options: ['Yes', 'No'] },
        { type: 'radio', name: 'anesthesiaAllergy', label: 'Are you allergic to anesthesia?', options: ['Yes', 'No'] },
      ],
    },
  };

  const MESSAGES = [
    {
      id: 'msg-1',
      sender: 'Barangay Health Center',
      role: 'Appointment Reminder',
      type: 'clinic',
      time: '12m ago',
      subject: 'Your General Consultation is tomorrow',
      preview: 'Your General Consultation is tomorrow at 9:00 AM in the morning. Please arrive 10 minutes early.',
      body: 'Your General Consultation is scheduled for tomorrow at 9:00 AM. Please bring your health QR card and arrive 10 minutes early at the Barangay Bayugo Health Center.',
    },
    {
      id: 'msg-2',
      sender: 'Clinic Admin',
      role: 'Barangay Health Center',
      type: 'clinic',
      time: '9:15 AM',
      subject: 'Free Pediatric Vaccination Drive',
      preview: 'Advisory: Free Pediatric Vaccination Drive on Nov 5. Bring your child’s vaccination card.',
      body: 'The Barangay Bayugo Health Center will hold a free pediatric vaccination drive on November 5, 8:00 AM to 12:00 PM. Bring your child’s vaccination card and health QR.',
    },
    {
      id: 'msg-3',
      sender: 'Dr. Santos (BHW)',
      role: 'Attending physician',
      type: 'doctor',
      time: '10:30 AM',
      subject: 'Appointment Confirmed: Oct 26, 10:00 AM',
      preview: 'Your appointment has been confirmed. Please proceed to the consultation room on time.',
      body: 'Your appointment on October 26 at 10:00 AM has been confirmed. Please proceed to the general consultation room and present your QR code at the front desk.',
    },
    {
      id: 'msg-4',
      sender: 'Nurse Reyes',
      role: 'Clinic nurse',
      type: 'doctor',
      time: 'Yesterday',
      subject: 'Follow-up: Your medical certificate is ready',
      preview: 'Your medical certificate is ready for pickup at the health center.',
      body: 'Your medical certificate is now ready. You may pick it up at the records desk from Monday to Friday, 8:00 AM to 5:00 PM, or view it in Health Records.',
    },
    {
      id: 'msg-5',
      sender: 'Barangay Health Worker',
      role: 'BHW',
      type: 'bhw',
      time: 'Mon',
      subject: 'Reminder: Bring your QR Health Card',
      preview: 'Please bring your QR Health Card for your scheduled visit this week.',
      body: 'Reminder from your BHW: please bring your QR Health Card and a valid ID for your scheduled visit this week.',
    },
  ];

  const DEFAULT_DEVICE = {
    id: 'device-samsung',
    name: 'Samsung (X1010)',
    platform: 'Android • BayuGo-Konsulta app',
    linkedAt: '8 Oct 2024, 9:31 PM',
  };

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
    privacy: { title: 'Privacy & consent', subtitle: 'How your information is collected and used.' },
    help: { title: 'Help & support', subtitle: 'We are here for you.' },
    invite: { title: 'Invitation pending', subtitle: 'Lloyd Salvacion • Spouse' },
    'cancel-appointment': { title: 'Cancel appointment', subtitle: 'This cannot be undone.' },
    'change-password': { title: 'Change password', subtitle: 'Use at least 6 characters.' },
    'delete-account': { title: 'Delete my account', subtitle: 'This removes your data from this device.' },
    message: { title: 'Message', subtitle: '' },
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
      dependents: [],
      customNotifications: [],
      read: [],
      readMessages: [],
      settings: {
        reminders: true,
        results: true,
        announcements: false,
        push: true,
        marketing: false,
      },
      auth: {
        signedIn: false,
        pin: '2468',
        pinEnabled: true,
        email: DEFAULT_PROFILE.email,
      },
      devices: [{ ...DEFAULT_DEVICE }],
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
        auth: { ...base.auth, ...(parsed.auth || {}) },
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : base.appointments,
        pendingMembers: Array.isArray(parsed.pendingMembers) ? parsed.pendingMembers : [],
        dependents: Array.isArray(parsed.dependents) ? parsed.dependents : [],
        customNotifications: Array.isArray(parsed.customNotifications) ? parsed.customNotifications : [],
        read: Array.isArray(parsed.read) ? parsed.read : [],
        readMessages: Array.isArray(parsed.readMessages) ? parsed.readMessages : [],
        devices: Array.isArray(parsed.devices) ? parsed.devices : base.devices,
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

  const AUTH_SCREENS = [
    'splash', 'login', 'register', 'verify', 'personal-details', 'account-created',
    'pin', 'pin-creation', 'forgot-pin', 'privacy-policy', 'terms',
  ];

  const SCREENS = [
    ...AUTH_SCREENS,
    'home', 'notifications', 'messages', 'qr', 'family', 'family-add', 'family-register',
    'dependent', 'vaccination', 'history', 'services', 'book', 'records', 'appointments',
    'profile', 'edit-profile', 'settings', 'manage-notifications', 'manage-device',
  ];

  const SCREEN_TITLES = {
    splash: 'Welcome',
    login: 'Log In',
    register: 'Create Account',
    verify: 'Verify Account',
    'personal-details': 'Personal Details',
    'account-created': 'Account Created',
    pin: 'Enter MPIN',
    'pin-creation': 'Create PIN',
    'forgot-pin': 'Forgot PIN',
    'privacy-policy': 'Privacy Policy',
    terms: 'Terms of Service',
    home: 'Home',
    notifications: 'Notifications',
    messages: 'Messages',
    qr: 'My Health QR',
    family: 'Family Tree',
    'family-add': 'Add Family Member',
    'family-register': 'Register Dependent',
    dependent: 'Dependent Details',
    vaccination: 'Vaccination Card',
    history: 'Medical History',
    services: 'Health Services',
    book: 'Book Appointment',
    records: 'Health Records',
    appointments: 'My Appointments',
    profile: 'My Profile',
    'edit-profile': 'Edit My Profile',
    settings: 'Settings',
    'manage-notifications': 'Manage Notifications',
    'manage-device': 'Manage Linked Device',
  };

  const HOME_ACTION_SCREENS = [
    'qr', 'family', 'family-add', 'family-register', 'dependent', 'vaccination', 'history',
    'records', 'appointments', 'profile', 'book', 'messages', 'edit-profile', 'settings',
    'manage-notifications', 'manage-device',
  ];

  const FULLSCREEN_SCREENS = [
    'family', 'dependent', 'vaccination', 'history', 'book', 'messages', 'edit-profile',
    'settings', 'manage-notifications', 'manage-device', 'family-add', 'family-register',
  ];

  let currentScreen = 'splash';
  let weekStart = startOfWeek(new Date());
  let selectedDate = todayISO();
  let announcementIndex = 0;
  let notifFilter = 'all';
  let unreadOnly = false;
  let recordMember = 'katherine';
  let historyMember = 'luisa';
  let apptTab = 'upcoming';
  let pendingHomeDate = null;
  let toastTimer = null;
  let lastFocused = null;
  let registrationDraft = { fullName: '', email: '', phone: '' };
  let verifyTimer = null;
  let verifySeconds = 50;
  let pinBuffer = '';
  let pinCreationReturn = 'settings';
  let familyMode = 'adult';
  let familyDraft = null;
  let messageFilter = 'all';
  let bookingDraft = null;
  let bookingReviewed = false;
  let bookingReturnScreen = 'services';
  let legalReturnScreen = 'login';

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

  const LEGAL_SCREENS = ['privacy-policy', 'terms'];

  function navigate(screen, options = {}) {
    if (!SCREENS.includes(screen)) screen = 'home';

    closeSheet(true);
    closeDocument(true);

    if (LEGAL_SCREENS.includes(screen) && !LEGAL_SCREENS.includes(currentScreen)) {
      legalReturnScreen = currentScreen;
    }
    if (screen === 'home' && pendingHomeDate) {
      selectedDate = pendingHomeDate;
      weekStart = startOfWeek(parseISO(selectedDate));
      pendingHomeDate = null;
    }

    const isAuth = AUTH_SCREENS.includes(screen);
    currentScreen = screen;
    $$('.screen').forEach((section) => {
      section.classList.toggle('is-active', section.dataset.screen === screen);
    });

    app.classList.toggle('is-auth', isAuth);
    app.classList.toggle('is-document', !isAuth && FULLSCREEN_SCREENS.includes(screen));

    if (screen === 'login') {
      const form = $('[data-form="login"]');
      if (form) {
        $('[data-error="login"]', form).textContent = '';
      }
    }
    if (screen === 'verify') {
      const phone = $('#verifyPhone');
      if (phone) phone.textContent = registrationDraft.phone || state.profile.phone || '09xx xxx xxxx';
      startVerifyCountdown();
    } else {
      stopVerifyCountdown();
    }
    if (screen === 'personal-details') {
      const form = $('[data-form="personal-details"]');
      if (form && state.profile.birthdate) {
        form.birthdate.value = state.profile.birthdate;
      }
    }
    if (screen === 'pin') {
      pinBuffer = '';
      updatePinDots();
      const error = $('#pinError');
      if (error) error.textContent = '';
    }
    if (screen === 'pin-creation') {
      const form = $('[data-form="pin-creation"]');
      if (form) form.reset();
    }
    if (screen === 'home') {
      renderHome();
      setGreeting();
    }
    if (screen === 'notifications') renderNotifications();
    if (screen === 'messages') renderMessages();
    if (screen === 'qr') renderQr();
    if (screen === 'family') {
      renderFamily();
      requestAnimationFrame(() => requestAnimationFrame(drawTree));
    }
    if (screen === 'family-add') renderFamilyAdd();
    if (screen === 'family-register') renderFamilyRegister();
    if (screen === 'dependent') setDepTab('main');
    if (screen === 'history') renderHistory(options.member || historyMember);
    if (screen === 'services') renderServices();
    if (screen === 'book') prepareBook(options);
    if (screen === 'records') renderRecords();
    if (screen === 'appointments') renderAppointments();
    if (screen === 'profile') renderProfile();
    if (screen === 'edit-profile') renderEditProfile();
    if (screen === 'manage-notifications') renderNotificationSettings();
    if (screen === 'manage-device') renderDevices();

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
   *  Onboarding, login and PIN
   * ------------------------------------------------------------------ */

  function startVerifyCountdown() {
    stopVerifyCountdown();
    verifySeconds = 50;
    const label = $('#resendTimer');
    const tick = () => {
      if (!label) return;
      label.textContent = `00:${String(Math.max(0, verifySeconds)).padStart(2, '0')}`;
      if (verifySeconds <= 0) {
        clearInterval(verifyTimer);
        verifyTimer = null;
        const button = $('[data-action="resend-code"]');
        if (button) button.disabled = false;
      }
      verifySeconds -= 1;
    };
    tick();
    verifyTimer = setInterval(tick, 1000);
  }

  function stopVerifyCountdown() {
    if (verifyTimer) {
      clearInterval(verifyTimer);
      verifyTimer = null;
    }
  }

  function signInDemo() {
    state.auth.signedIn = true;
    saveState();
    pinBuffer = '';
    navigate('home');
    showToast('Welcome back, Katherine!');
  }

  function handleLoginSubmit(form) {
    const data = new FormData(form);
    const identity = String(data.get('identity') || '').trim();
    const password = String(data.get('password') || '');
    const error = $('[data-error="login"]', form);
    error.textContent = '';

    if (!identity || !password) {
      error.textContent = 'Please enter your email or mobile number and password.';
      return;
    }

    state.auth.signedIn = true;
    state.auth.email = identity;
    saveState();

    if (state.auth.pinEnabled && state.auth.pin) {
      navigate('pin');
      showToast('Enter your 4-digit MPIN to continue.');
    } else {
      navigate('home');
      showToast('Welcome back to BayuGo-Konsulta!');
    }
  }

  function handleRegisterSubmit(form) {
    const data = new FormData(form);
    const fullName = String(data.get('fullName') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const password = String(data.get('password') || '');
    const confirm = String(data.get('confirm') || '');
    const consent = data.get('privacyConsent');
    const error = $('[data-error="register"]', form);
    error.textContent = '';

    if (fullName.length < 3) {
      error.textContent = 'Please enter your full name.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = 'Please enter a valid email address.';
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      error.textContent = 'Please enter a valid mobile number.';
      return;
    }
    if (password.length < 6) {
      error.textContent = 'Use at least 6 characters for your password.';
      return;
    }
    if (password !== confirm) {
      error.textContent = 'Your passwords do not match.';
      return;
    }
    if (!consent) {
      error.textContent = 'Please agree to the Privacy Policy and Terms of Service to continue.';
      return;
    }

    registrationDraft = { fullName, email, phone };
    navigate('verify');
  }

  function handleVerifySubmit(form) {
    const data = new FormData(form);
    const code = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6']
      .map((name) => String(data.get(name) || '').trim())
      .join('');
    const error = $('[data-error="verify"]', form);
    error.textContent = '';

    if (code.length !== 6) {
      error.textContent = 'Enter the complete 6-digit verification code.';
      return;
    }

    stopVerifyCountdown();
    navigate('personal-details');
  }

  function handlePersonalDetailsSubmit(form) {
    const data = new FormData(form);
    const birthdate = String(data.get('birthdate') || '');
    const municipality = String(data.get('municipality') || '');
    const barangay = String(data.get('barangay') || '');
    const address = String(data.get('address') || '').trim();
    const sex = String(data.get('sex') || '');
    const error = $('[data-error="details"]', form);
    error.textContent = '';

    if (!birthdate || !municipality || !barangay || !sex) {
      error.textContent = 'Please complete all your personal details.';
      return;
    }

    const name = splitFullName(registrationDraft.fullName || displayName());
    state.profile = {
      ...state.profile,
      ...name,
      birthdate,
      sex,
      phone: registrationDraft.phone || state.profile.phone,
      email: registrationDraft.email || state.profile.email,
      address: address ? `${address}, ${barangay}, ${municipality}` : `${barangay}, ${municipality}`,
    };
    state.auth.email = state.profile.email;
    state.auth.signedIn = true;
    saveState();
    renderProfile();
    navigate('account-created');
  }

  function updatePinDots() {
    $$('#pinDots span').forEach((dot, index) => {
      dot.classList.toggle('is-filled', index < pinBuffer.length);
    });
  }

  function verifyPin() {
    const error = $('#pinError');
    if (!error) return;
    error.textContent = '';

    if (pinBuffer.length !== 4) return;

    if (pinBuffer === String(state.auth.pin || '2468')) {
      state.auth.signedIn = true;
      saveState();
      pinBuffer = '';
      updatePinDots();
      navigate('home');
      showToast('Welcome back to BayuGo-Konsulta!');
    } else {
      error.textContent = 'Incorrect PIN. Please try again.';
      pinBuffer = '';
      updatePinDots();
      const dots = $('#pinDots');
      if (dots) {
        dots.classList.add('is-error');
        setTimeout(() => dots.classList.remove('is-error'), 420);
      }
    }
  }

  function handlePinDigit(digit) {
    if (currentScreen !== 'pin' || pinBuffer.length >= 4) return;
    pinBuffer += String(digit);
    updatePinDots();
    const error = $('#pinError');
    if (error) error.textContent = '';
    if (pinBuffer.length === 4) setTimeout(verifyPin, 140);
  }

  function handlePinCreationSubmit(form) {
    const data = new FormData(form);
    const pin = String(data.get('pin') || '');
    const confirm = String(data.get('confirm') || '');
    const error = $('[data-error="pin"]', form);
    error.textContent = '';

    if (!/^\d{4}$/.test(pin)) {
      error.textContent = 'Your PIN must be exactly 4 digits.';
      return;
    }
    if (pin !== confirm) {
      error.textContent = 'Your PINs do not match.';
      return;
    }

    state.auth.pin = pin;
    state.auth.pinEnabled = true;
    const destination = pinCreationReturn;
    if (destination !== 'login') state.auth.signedIn = true;
    saveState();
    form.reset();

    pinCreationReturn = 'settings';
    navigate(destination === 'login' ? 'login' : destination);
    showToast('Your 4-digit PIN has been updated.');
  }

  function handleForgotPinSubmit(form) {
    const data = new FormData(form);
    const phone = String(data.get('phone') || '').replace(/\s/g, '');
    const error = $('[data-error="forgot"]', form);
    error.textContent = '';

    if (phone.replace(/\D/g, '').length < 10) {
      error.textContent = 'Enter your registered mobile number.';
      return;
    }

    pinCreationReturn = 'login';
    navigate('pin-creation');
    showToast('A 6-digit OTP has been sent to your mobile number.');
  }

  function logout() {
    state.auth.signedIn = false;
    pinBuffer = '';
    saveState();
    navigate('splash');
    showToast('You have been logged out.');
  }

  function goBack() {
    const target = LEGAL_SCREENS.includes(legalReturnScreen) ? 'login' : legalReturnScreen;
    navigate(SCREENS.includes(target) ? target : 'login');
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
   *  Messages
   * ------------------------------------------------------------------ */

  function renderMessages() {
    $$('#messageFilters [data-message-filter]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.messageFilter === messageFilter);
    });

    const items = MESSAGES.filter((message) => messageFilter === 'all' || message.type === messageFilter);
    const list = $('#messageList');
    if (!list) return;

    if (!items.length) {
      list.innerHTML = `
        <div class="notif-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-message"/></svg>
          <h3>No messages yet</h3>
          <p>Messages from the clinic and your health workers will appear here.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = items.map((message) => {
      const unread = !state.readMessages.includes(message.id);
      return `
        <button class="message-card ${unread ? 'is-unread' : ''}" type="button" data-message="${esc(message.id)}">
          <span class="message-card__avatar">${esc(initials(message.sender))}</span>
          <span class="message-card__body">
            <span class="message-card__top">
              <strong>${esc(message.sender)}</strong>
              <time>${esc(message.time)}</time>
            </span>
            <span class="message-card__subject">${esc(message.subject)}</span>
            <span class="message-card__preview">${esc(message.preview)}</span>
          </span>
          ${unread ? '<span class="message-card__dot" aria-label="Unread"></span>' : ''}
        </button>
      `;
    }).join('');
  }

  function openMessage(id) {
    const message = MESSAGES.find((item) => item.id === id);
    if (!message) return;

    if (!state.readMessages.includes(id)) {
      state.readMessages.push(id);
      saveState();
      renderMessages();
    }

    openSheet('message', {
      title: message.sender,
      subtitle: `${message.role} • ${message.time}`,
      body: `
        <div class="message-sheet">
          <p class="message-sheet__subject">${esc(message.subject)}</p>
          <p class="sheet-text">${esc(message.body)}</p>
          <div class="sheet-kv message-sheet__meta">
            <div>
              <svg class="icon" aria-hidden="true"><use href="#i-shield-check"/></svg>
              <div><strong>Barangay Bayugo Health Center</strong><small>Health center message</small></div>
            </div>
          </div>
        </div>
        <button class="btn btn--primary sheet-cta" type="button" data-close-sheet>Close</button>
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

      ${state.dependents.map((dependent) => `
        <div class="tree-row tree-row--single">
          <button class="tree-card" type="button" data-dependent="${esc(dependent.id)}" aria-label="View ${esc(dependent.name)}’s dependent records">
            <span class="tree-card__label">${esc(dependent.relationship)}</span>
            <span class="tree-card__name">${esc(dependent.name)}</span>
            <span class="tree-card__action">Dependent records ›</span>
          </button>
        </div>
      `).join('')}
    `;

    const totalMembers = 4 + state.dependents.length;
    $('#familyMeta').textContent = state.pendingMembers.length
      ? `${totalMembers} members • ${state.pendingMembers.length} pending invitation${state.pendingMembers.length > 1 ? 's' : ''}`
      : `${totalMembers} members • Family Data`;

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
    const requested = SERVICES.find((service) => service.id === options.service);
    const service = requested || SERVICES[0];
    const age = ageFromBirthdate(state.profile.birthdate);

    bookingDraft = {
      serviceId: service.id,
      step: 1,
      bookingFor: 'myself',
      fullName: displayName(),
      relationship: '',
      ageYears: age || '',
      ageMonths: '0',
      sex: state.profile.sex || 'Female',
      assistance: [],
      date: tomorrowISO(),
      time: '10:00 AM',
      notes: '',
      details: {},
    };
    bookingReviewed = false;
    bookingReturnScreen = options.returnTo || 'services';

    const wizard = $('#bookWizard');
    const success = $('#bookSuccess');
    if (wizard) wizard.hidden = false;
    if (success) success.hidden = true;
    renderBooking();
  }

  function bookingService() {
    return SERVICES.find((service) => service.id === (bookingDraft && bookingDraft.serviceId)) || SERVICES[0];
  }

  function bookingFlow() {
    return SERVICE_FLOWS[bookingService().id] || SERVICE_FLOWS.general;
  }

  function bookingField(field) {
    const value = bookingDraft.details[field.name];
    const name = esc(field.name);
    const label = esc(field.label);

    if (field.type === 'checks') {
      const selected = Array.isArray(value) ? value : [];
      return `
        <div class="field">
          <span>${label}</span>
          <div class="check-grid">
            ${field.options.map((option) => `
              <label class="check">
                <input type="checkbox" name="${name}" value="${esc(option)}" ${selected.includes(option) ? 'checked' : ''}>
                <span>${esc(option)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (field.type === 'radio') {
      const current = value || 'No';
      return `
        <div class="field">
          <span>${label}</span>
          <div class="choice-row">
            ${field.options.map((option) => `
              <label class="choice">
                <input type="radio" name="${name}" value="${esc(option)}" ${current === option ? 'checked' : ''}>
                <span>${esc(option)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (field.type === 'select') {
      return `
        <label class="field">
          <span>${label}</span>
          <select name="${name}">
            <option value="">Select</option>
            ${field.options.map((option) => `
              <option ${value === option ? 'selected' : ''}>${esc(option)}</option>
            `).join('')}
          </select>
        </label>
      `;
    }

    if (field.type === 'date') {
      return `
        <label class="field">
          <span>${label}</span>
          <input type="date" name="${name}" value="${esc(value || '')}" max="${todayISO()}">
        </label>
      `;
    }

    if (field.type === 'number') {
      return `
        <label class="field">
          <span>${label}</span>
          <input type="number" name="${name}" min="0" value="${esc(value || '')}" placeholder="${esc(field.placeholder || '')}">
        </label>
      `;
    }

    return `
      <label class="field">
        <span>${label}</span>
        <input type="text" name="${name}" value="${esc(value || '')}" placeholder="${esc(field.placeholder || '')}">
      </label>
    `;
  }

  function renderBooking() {
    if (!bookingDraft) {
      prepareBook();
      return;
    }

    const wizard = $('#bookWizard');
    if (!wizard) return;
    const service = bookingService();
    const flow = bookingFlow();
    const title = $('#bookTitle');
    if (title) title.textContent = 'BOOK APPOINTMENT';
    wizard.hidden = false;
    $('#bookSuccess').hidden = true;

    if (bookingReviewed) {
      renderBookingReview();
      return;
    }

    const step = bookingDraft.step || 1;
    if (step === 1) {
      const relationHidden = bookingDraft.bookingFor === 'myself' ? 'hidden' : '';
      wizard.innerHTML = `
        <div class="booking-progress" aria-label="Step 1 of 2">
          <span class="is-active">01 / PATIENT DETAILS</span>
          <span>02 / ${esc(flow.step2)}</span>
        </div>

        <div class="booking-hero">
          <span class="booking-hero__service">${esc(service.name)}</span>
          <h2>${esc(flow.tagline)}</h2>
          <p>${esc(service.desc)}</p>
          <button class="link-btn" type="button" data-nav="services">Change service</button>
        </div>

        <form class="form" data-form="booking-patient" novalidate>
          <span class="booking-step-label">01 / PATIENT DETAILS</span>
          <div class="booking-patient-card">
            <div class="field">
              <span>Who are you booking for?</span>
              <div class="choice-cards">
                <label class="choice-card">
                  <input type="radio" name="bookingFor" value="myself" ${bookingDraft.bookingFor === 'myself' ? 'checked' : ''}>
                  <strong>Myself</strong>
                  <small>${esc(displayName())}</small>
                </label>
                <label class="choice-card">
                  <input type="radio" name="bookingFor" value="other" ${bookingDraft.bookingFor === 'other' ? 'checked' : ''}>
                  <strong>Someone else</strong>
                  <small>A family member or dependent</small>
                </label>
              </div>
            </div>

            <label class="field">
              <span>Full name <em>Surname, First Name</em></span>
              <input name="fullName" type="text" value="${esc(bookingDraft.fullName || '')}" required>
            </label>

            <div class="field-row">
              <label class="field">
                <span>Age</span>
                <div class="age-row">
                  <input name="ageYears" type="number" min="0" max="120" value="${esc(bookingDraft.ageYears || '')}" placeholder="0" aria-label="Age in years">
                  <small>Years</small>
                  <input name="ageMonths" type="number" min="0" max="11" value="${esc(bookingDraft.ageMonths || '0')}" placeholder="0" aria-label="Age in months">
                  <small>Months</small>
                </div>
              </label>
              <label class="field">
                <span>Sex</span>
                <select name="sex">
                  <option ${bookingDraft.sex === 'Female' ? 'selected' : ''}>Female</option>
                  <option ${bookingDraft.sex === 'Male' ? 'selected' : ''}>Male</option>
                  <option ${bookingDraft.sex === 'Prefer not to say' ? 'selected' : ''}>Prefer not to say</option>
                </select>
              </label>
            </div>

            <label class="field" id="bookingRelationField" ${relationHidden}>
              <span>Relation to the patient</span>
              <input name="relationship" type="text" value="${esc(bookingDraft.relationship || '')}" placeholder="e.g. Mother, Spouse, Guardian">
            </label>

            <div class="field">
              <span>Do you need special assistance?</span>
              <div class="check-grid">
                ${['Pregnant', 'Person with Disability', 'Senior Citizen'].map((option) => `
                  <label class="check">
                    <input type="checkbox" name="assistance" value="${option}" ${bookingDraft.assistance.includes(option) ? 'checked' : ''}>
                    <span>${option}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <p class="field-help">We use these details to prepare the right health worker and assistance for your visit.</p>
            <p class="field-error" data-error="booking-patient"></p>
          </div>

          <button class="btn btn--primary btn--block" type="submit">Continue to ${esc(flow.step2.toLowerCase())}</button>
        </form>
      `;
      appMain.scrollTop = 0;
      return;
    }

    wizard.innerHTML = `
      <div class="booking-progress" aria-label="Step 2 of 2">
        <span>01 / PATIENT DETAILS</span>
        <span class="is-active">02 / ${esc(flow.step2)}</span>
      </div>

      <div class="booking-hero">
        <span class="booking-hero__service">${esc(service.name)}</span>
        <h2>${esc(flow.tagline)}</h2>
        <p>Tell us what the health worker should know before your visit.</p>
      </div>

      <form class="form" data-form="booking-details" novalidate>
        <span class="booking-step-label">02 / ${esc(flow.step2)}</span>
        <div class="booking-patient-card">
          ${flow.fields.map(bookingField).join('')}

          <div class="field-row">
            <label class="field">
              <span>Preferred date</span>
              <input type="date" name="date" value="${esc(bookingDraft.date || tomorrowISO())}" min="${todayISO()}" required>
            </label>
            <label class="field">
              <span>Preferred time</span>
              <select name="time">
                ${['8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '1:00 PM', '2:00 PM', '3:00 PM'].map((time) => `
                  <option ${bookingDraft.time === time ? 'selected' : ''}>${time}</option>
                `).join('')}
              </select>
            </label>
          </div>

          <label class="field">
            <span>Notes for the health worker (optional)</span>
            <textarea name="notes" rows="3" placeholder="Tell us anything else we should know…">${esc(bookingDraft.notes || '')}</textarea>
          </label>

          <p class="field-error" data-error="booking-details"></p>
        </div>

        <div class="booking-note">
          <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
          <span>Your appointment is not booked yet. Review your details before continuing.</span>
        </div>

        <button class="btn btn--primary btn--block" type="submit">Review details</button>
      </form>
    `;
    appMain.scrollTop = 0;
  }

  function detailValue(field, value) {
    if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
    if (!value) return '—';
    if (field.type === 'date') return fmtLong(value);
    return String(value);
  }

  function renderBookingReview() {
    const wizard = $('#bookWizard');
    if (!wizard) return;
    const service = bookingService();
    const flow = bookingFlow();
    const ageText = [bookingDraft.ageYears && `${bookingDraft.ageYears} yrs`, bookingDraft.ageMonths && `${bookingDraft.ageMonths} mos`]
      .filter(Boolean)
      .join(' ') || '—';
    const detailRows = flow.fields
      .map((field) => ({ label: field.label, value: detailValue(field, bookingDraft.details[field.name]) }))
      .filter((row) => row.value !== '—');

    wizard.innerHTML = `
      <div class="booking-progress" aria-label="Review details">
        <span>01 / PATIENT DETAILS</span>
        <span class="is-active">02 / REVIEW</span>
      </div>

      <div class="booking-hero">
        <span class="booking-hero__service">${esc(service.name)}</span>
        <h2>Review your details before continuing.</h2>
        <p>Please check the information below. You can go back and edit it before booking.</p>
      </div>

      <div class="review-summary">
        <div class="review-summary__row"><span>Service</span><strong>${esc(service.name)}</strong></div>
        <div class="review-summary__row"><span>Patient</span><strong>${esc(bookingDraft.fullName)}</strong></div>
        <div class="review-summary__row"><span>Booking for</span><strong>${bookingDraft.bookingFor === 'myself' ? 'Myself' : esc(bookingDraft.relationship || 'Someone else')}</strong></div>
        <div class="review-summary__row"><span>Age / Sex</span><strong>${esc(ageText)} • ${esc(bookingDraft.sex)}</strong></div>
        <div class="review-summary__row"><span>Schedule</span><strong>${esc(fmtLong(bookingDraft.date))} • ${esc(bookingDraft.time)}</strong></div>
        <div class="review-summary__row"><span>Assistance</span><strong>${bookingDraft.assistance.length ? esc(bookingDraft.assistance.join(', ')) : 'None'}</strong></div>
      </div>

      ${detailRows.length ? `
        <div class="review-details">
          <h3>${esc(flow.step2)}</h3>
          <ul>
            ${detailRows.map((row) => `<li><strong>${esc(row.label)}:</strong> ${esc(row.value)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <div class="booking-note">
        <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
        <span>Your appointment is not booked yet.</span>
      </div>

      <form class="form" data-form="booking-confirm" novalidate>
        <label class="consent">
          <input type="checkbox" name="consent" required>
          <span>I consent to the collection and processing of my health information by Barangay Bayugo Health Center under the Data Privacy Act of 2012 (RA 10173).</span>
        </label>
        <p class="field-error" data-error="booking-confirm"></p>
        <button class="btn btn--primary btn--block" type="submit">Confirm appointment</button>
        <button class="btn btn--ghost btn--block" type="button" data-action="book-edit">Edit details</button>
      </form>
    `;
    appMain.scrollTop = 0;
  }

  function handleBookingPatient(form) {
    const data = new FormData(form);
    const bookingFor = String(data.get('bookingFor') || 'myself');
    const fullName = String(data.get('fullName') || '').trim();
    const relationship = String(data.get('relationship') || '').trim();
    const error = $('[data-error="booking-patient"]', form);
    error.textContent = '';

    if (!fullName) {
      error.textContent = 'Please enter the patient’s full name.';
      return;
    }
    if (bookingFor === 'other' && !relationship) {
      error.textContent = 'Please tell us your relationship to the patient.';
      return;
    }

    bookingDraft = {
      ...bookingDraft,
      bookingFor,
      fullName,
      relationship: bookingFor === 'myself' ? 'Self' : relationship,
      ageYears: String(data.get('ageYears') || ''),
      ageMonths: String(data.get('ageMonths') || '0'),
      sex: String(data.get('sex') || 'Female'),
      assistance: data.getAll('assistance').map(String),
      step: 2,
    };
    bookingReviewed = false;
    renderBooking();
  }

  function handleBookingDetails(form) {
    const data = new FormData(form);
    const flow = bookingFlow();
    const details = {};
    flow.fields.forEach((field) => {
      details[field.name] = field.type === 'checks'
        ? data.getAll(field.name).map(String)
        : String(data.get(field.name) || '').trim();
    });

    const date = String(data.get('date') || '');
    const time = String(data.get('time') || '');
    const error = $('[data-error="booking-details"]', form);
    error.textContent = '';

    if (!date || date < todayISO()) {
      error.textContent = 'Please choose today or a future date.';
      return;
    }
    if (!time) {
      error.textContent = 'Please choose a time slot.';
      return;
    }

    bookingDraft = {
      ...bookingDraft,
      date,
      time,
      notes: String(data.get('notes') || '').trim(),
      details,
    };
    bookingReviewed = true;
    renderBookingReview();
  }

  function confirmBooking(form) {
    const data = new FormData(form);
    const consent = data.get('consent');
    const error = $('[data-error="booking-confirm"]', form);
    error.textContent = '';

    if (!consent) {
      error.textContent = 'Please give your consent to process your health information.';
      return;
    }

    const service = bookingService();
    const duplicate = state.appointments.find((appointment) => (
      appointment.status !== 'Cancelled'
      && appointment.date === bookingDraft.date
      && appointment.time === bookingDraft.time
      && appointment.patient === bookingDraft.fullName
    ));

    if (duplicate) {
      error.textContent = 'There is already an appointment for this patient at that time.';
      return;
    }

    const appointment = {
      id: `appt-${Date.now()}`,
      serviceId: service.id,
      service: service.name,
      patient: bookingDraft.fullName,
      patientId: bookingDraft.bookingFor === 'myself' ? 'katherine' : 'dependent',
      date: bookingDraft.date,
      time: bookingDraft.time,
      status: 'Confirmed',
      ref: `BK-${String(new Date().getFullYear()).slice(-2)}${pad(new Date().getMonth() + 1)}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      symptoms: bookingDraft.details.symptoms || [],
      notes: bookingDraft.notes,
      details: bookingDraft.details,
    };

    state.appointments.push(appointment);
    state.customNotifications.unshift({
      id: `notif-${appointment.id}`,
      type: 'appointment',
      title: 'Appointment confirmed',
      body: `Your ${service.name} is scheduled on ${fmtLong(bookingDraft.date)} at ${bookingDraft.time}.`,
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

    $('#bookWizard').hidden = true;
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

    $('#statFamily').textContent = String(4 + state.dependents.length + state.pendingMembers.length);
    $('#statRecords').textContent = String((RECORDS.katherine || []).length);
    $('#statAppointments').textContent = String(
      state.appointments.filter((appointment) => appointment.status !== 'Cancelled').length,
    );

    const homeAvatar = $('.health-id__avatar');
    if (homeAvatar) homeAvatar.setAttribute('aria-label', `${name} profile`);
  }

  function renderEditProfile() {
    const p = state.profile;
    const name = displayName();
    const fullName = $('#editFullName');
    const birthdate = $('#editBirthdate');
    const phone = $('#editPhone');
    const email = $('#editEmail');
    const address = $('#editAddress');
    const sex = $('#editSex');
    const avatar = $('#editAvatar');
    const display = $('#editDisplayName');

    if (fullName) fullName.value = name;
    if (birthdate) birthdate.value = p.birthdate || '';
    if (phone) phone.value = p.phone || '';
    if (email) email.value = p.email || '';
    if (address) address.value = p.address || '';
    if (sex) sex.value = p.sex || 'Female';
    if (avatar) avatar.textContent = initials(name);
    if (display) display.textContent = name;
  }

  function renderNotificationSettings() {
    $$('[data-setting]').forEach((input) => {
      if (input.closest('[data-screen="manage-notifications"]')) {
        input.checked = Boolean(state.settings[input.dataset.setting]);
      }
    });
  }

  function renderDevices() {
    const list = $('#deviceList');
    if (!list) return;

    if (!state.devices.length) {
      list.innerHTML = `
        <div class="device-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-device"/></svg>
          <p>No device is currently linked.</p>
          <button class="btn btn--ghost btn--block" type="button" data-action="link-device">Link this device</button>
        </div>
      `;
      return;
    }

    list.innerHTML = state.devices.map((device) => `
      <article class="device-card">
        <span class="device-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-device"/></svg></span>
        <div>
          <h3>${esc(device.name)}</h3>
          <p>${esc(device.platform)}</p>
          <p>Date linked: ${esc(device.linkedAt)}</p>
        </div>
        <div class="device-card__actions">
          <span class="badge badge--green">Active</span>
          <button class="device-card__remove" type="button" data-action="remove-device" data-id="${esc(device.id)}">Remove</button>
        </div>
      </article>
    `).join('');
  }

  function renderFamilyAdd() {
    $$('[data-family-mode]').forEach((button) => {
      const active = button.dataset.familyMode === familyMode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });

    const submit = $('#familyAddSubmit');
    const help = $('#familyModeHelp');
    const emailField = $('#familyEmailField');
    if (submit) submit.textContent = familyMode === 'adult' ? 'Send Invitation' : 'Continue';
    if (help) {
      help.textContent = familyMode === 'adult'
        ? 'You send an invitation to their email. They accept and choose what to share. Their shared history appears in Family Tree.'
        : 'Add the child’s basic details now. Their records will be managed by you as their parent or guardian.';
    }
    if (emailField) emailField.hidden = familyMode !== 'adult';

    if (familyDraft) {
      const form = $('[data-form="family-add"]');
      if (form) {
        if (form.name) form.name.value = familyDraft.name || '';
        if (form.relationship) form.relationship.value = familyDraft.relationship || 'Brother';
        if (form.email) form.email.value = familyDraft.email || '';
      }
    }
  }

  function renderFamilyRegister() {
    const form = $('[data-form="family-register"]');
    if (!form) return;
    if (familyDraft) {
      if (form.name) form.name.value = familyDraft.name || '';
      if (form.relationship) form.relationship.value = familyDraft.relationship || 'Son';
      if (form.email) form.email.value = familyDraft.email || '';
    }
  }

  function handleEditProfile(form) {
    const data = new FormData(form);
    const fullName = String(data.get('fullName') || '').trim();
    const birthdate = String(data.get('birthdate') || '');
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const address = String(data.get('address') || '').trim();
    const sex = String(data.get('sex') || 'Female');
    const error = $('[data-error="edit-profile"]', form);
    error.textContent = '';

    if (fullName.length < 3) {
      error.textContent = 'Please enter your full name.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = 'Please enter a valid email address.';
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      error.textContent = 'Please enter a valid mobile number.';
      return;
    }

    state.profile = {
      ...state.profile,
      ...splitFullName(fullName),
      birthdate,
      phone,
      email,
      address,
      sex,
    };
    state.auth.email = email;
    saveState();
    renderProfile();
    renderHome();
    renderQr();
    navigate('profile');
    showToast('Your profile has been updated.');
  }

  function handleFamilyAdd(form) {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const relationship = String(data.get('relationship') || 'Brother');
    const email = String(data.get('email') || '').trim();
    const error = $('[data-error="family-add"]', form);
    error.textContent = '';

    if (name.length < 3) {
      error.textContent = 'Please enter their full name.';
      return;
    }

    familyDraft = { name, relationship, email };

    if (familyMode === 'dependent') {
      navigate('family-register');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = 'Please enter a valid email address for the invitation.';
      return;
    }

    state.pendingMembers.push({
      id: `pending-${Date.now()}`,
      name,
      relationship,
      email,
      birthdate: '',
      invitedAt: new Date().toISOString(),
    });
    saveState();
    familyDraft = null;
    renderPendingMembers();
    renderFamily();
    navigate('family');
    showToast(`Invitation sent to ${name}.`);
  }

  function handleFamilyRegister(form) {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const relationship = String(data.get('relationship') || 'Son');
    const birthdate = String(data.get('birthdate') || '');
    const sex = String(data.get('sex') || 'Male');
    const email = String(data.get('email') || '').trim();
    const consent = data.get('consent');
    const error = $('[data-error="family-register"]', form);
    error.textContent = '';

    if (name.length < 3) {
      error.textContent = 'Please enter the dependent’s full name.';
      return;
    }
    if (!birthdate) {
      error.textContent = 'Please enter the dependent’s date of birth.';
      return;
    }
    if (!consent) {
      error.textContent = 'Please confirm that you are the parent or legal guardian.';
      return;
    }

    state.dependents.push({
      id: `dependent-${Date.now()}`,
      name,
      relationship,
      birthdate,
      age: ageFromBirthdate(birthdate),
      sex,
      email,
      addedAt: new Date().toISOString(),
    });
    saveState();
    familyDraft = null;
    renderFamily();
    navigate('family');
    showToast(`${name} has been added to your family.`);
  }

  function removeDevice(id) {
    state.devices = state.devices.filter((device) => device.id !== id);
    saveState();
    renderDevices();
    showToast('Linked device removed.');
  }

  function linkDevice() {
    state.devices = [{ ...DEFAULT_DEVICE, linkedAt: new Date().toLocaleString('en-PH') }];
    saveState();
    renderDevices();
    showToast('This device is now linked to your account.');
  }

  function bookBack() {
    if (bookingReviewed) {
      bookingReviewed = false;
      renderBooking();
      return;
    }
    if (bookingDraft && bookingDraft.step === 2) {
      bookingDraft.step = 1;
      renderBooking();
      return;
    }
    navigate(bookingReturnScreen === 'home' ? 'home' : 'services');
  }

  function bookEdit() {
    bookingReviewed = false;
    if (bookingDraft) bookingDraft.step = 2;
    renderBooking();
  }

  function focusField(id) {
    const field = document.getElementById(id);
    if (!field) return;
    field.focus({ preventScroll: false });
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ------------------------------------------------------------------ *
   *  Sheets
   * ------------------------------------------------------------------ */

  function sheetContent(type, payload = {}) {
    if (type === 'notification' || type === 'message') {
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
          <p class="field-help" style="margin-top:10px">Appointment reminders are recommended so you do not miss a visit.</p>
        `,
      };
    }

    if (type === 'change-password') {
      return {
        ...SHEET_TITLES['change-password'],
        body: `
          <form class="sheet-form" data-form="change-password" novalidate>
            <label class="field">
              <span>Current password</span>
              <input name="current" type="password" autocomplete="current-password" placeholder="Enter current password" required>
            </label>
            <label class="field">
              <span>New password</span>
              <input name="password" type="password" autocomplete="new-password" placeholder="At least 6 characters" required>
            </label>
            <label class="field">
              <span>Confirm new password</span>
              <input name="confirm" type="password" autocomplete="new-password" placeholder="Re-enter new password" required>
            </label>
            <p class="field-error" data-error="password"></p>
            <div class="sheet-actions">
              <button class="btn btn--ghost" type="button" data-close-sheet>Cancel</button>
              <button class="btn btn--primary" type="submit">Update password</button>
            </div>
          </form>
        `,
      };
    }

    if (type === 'privacy') {
      return {
        ...SHEET_TITLES.privacy,
        body: `
          <p class="sheet-text">Your health information is handled in line with the <strong>Data Privacy Act of 2012 (RA 10173)</strong>. BayuGo-Konsulta only shares your records with authorized health workers and the family members you approve.</p>
          <ul class="sheet-list">
            <li>You control which family members can view your records.</li>
            <li>Dependent records are managed by a parent or guardian.</li>
            <li>You can download a copy of the data saved for you.</li>
            <li>You can delete your account data from this device at any time.</li>
          </ul>
          <button class="btn btn--ghost sheet-cta" type="button" data-nav="privacy-policy">Read the full Privacy Policy</button>
          <button class="btn btn--ghost sheet-cta" type="button" data-nav="terms">Read the Terms of Service</button>
          <button class="btn btn--ghost sheet-cta" type="button" data-action="download-data">
            <svg class="icon" aria-hidden="true"><use href="#i-download"/></svg>
            Download my data
          </button>
          <button class="btn btn--danger sheet-cta" type="button" data-action="open-delete-account">
            <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
            Delete my data
          </button>
        `,
      };
    }

    if (type === 'delete-account') {
      return {
        ...SHEET_TITLES['delete-account'],
        body: `
          <p class="sheet-text">This will delete your resident profile, appointments, family links and settings saved on this device. This cannot be undone.</p>
          <form class="sheet-form" data-form="delete-account" novalidate>
            <label class="consent">
              <input type="checkbox" name="confirmDelete" required>
              <span>I understand that my data on this device will be deleted.</span>
            </label>
            <p class="field-error" data-error="delete-account"></p>
            <div class="sheet-actions">
              <button class="btn btn--ghost" type="button" data-close-sheet>Cancel</button>
              <button class="btn btn--danger" type="submit">Delete my data</button>
            </div>
          </form>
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
    enhancePasswordFields(sheetBody);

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

  function deleteAccountData() {
    localStorage.removeItem(STORAGE_KEY);
    state = freshState();
    registrationDraft = { fullName: '', email: '', phone: '' };
    pinBuffer = '';
    closeSheet(true);
    renderHome();
    renderProfile();
    navigate('splash');
    showToast('Your data has been deleted from this device.');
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
      case 'open-delete-account':
        openSheet('delete-account');
        break;
      case 'go-back':
        goBack();
        break;
      case 'demo-login':
        signInDemo();
        break;
      case 'staff-login':
        window.location.href = 'admin/index.html#login';
        break;
      case 'enter-app':
        state.auth.signedIn = true;
        saveState();
        navigate('home');
        break;
      case 'resend-code':
        startVerifyCountdown();
        element.disabled = true;
        showToast('A new 6-digit code has been sent.');
        break;
      case 'use-demo-pin':
        pinBuffer = '';
        updatePinDots();
        showToast('Demo PIN is 2468.');
        break;
      case 'pin-backspace':
        pinBuffer = pinBuffer.slice(0, -1);
        updatePinDots();
        break;
      case 'skip-pin':
        state.auth.signedIn = true;
        saveState();
        navigate('home');
        showToast('PIN skipped for this demo session.');
        break;
      case 'logout':
        logout();
        break;
      case 'book-back':
        bookBack();
        break;
      case 'book-edit':
        bookEdit();
        break;
      case 'focus-field':
        focusField(element.dataset.field);
        break;
      case 'remove-device':
        removeDevice(element.dataset.id);
        break;
      case 'link-device':
        linkDevice();
        break;
      default:
        break;
    }
  }

  /* ------------------------------------------------------------------ *
   *  Events
   * ------------------------------------------------------------------ */

  document.addEventListener('click', (event) => {
    const passwordToggle = event.target.closest('[data-pw-toggle]');
    if (passwordToggle) {
      event.preventDefault();
      togglePasswordVisibility(passwordToggle);
      return;
    }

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

    const dependentCard = event.target.closest('[data-dependent]');
    if (dependentCard) {
      const dependent = state.dependents.find((item) => item.id === dependentCard.dataset.dependent);
      if (dependent) showToast(`${dependent.name} • ${dependent.relationship} • ${dependent.age || '—'} years old`);
      return;
    }

    const pickService = event.target.closest('[data-pick-service]');
    if (pickService) {
      navigate('book', { service: pickService.dataset.pickService });
      return;
    }

    const serviceCard = event.target.closest('[data-service]');
    if (serviceCard) {
      navigate('book', { service: serviceCard.dataset.service });
      return;
    }

    const pinDigit = event.target.closest('[data-pin-digit]');
    if (pinDigit) {
      handlePinDigit(pinDigit.dataset.pinDigit);
      return;
    }

    const familyModeButton = event.target.closest('[data-family-mode]');
    if (familyModeButton) {
      familyMode = familyModeButton.dataset.familyMode;
      renderFamilyAdd();
      return;
    }

    const messageFilterButton = event.target.closest('[data-message-filter]');
    if (messageFilterButton) {
      messageFilter = messageFilterButton.dataset.messageFilter;
      renderMessages();
      return;
    }

    const messageCard = event.target.closest('[data-message]');
    if (messageCard) {
      openMessage(messageCard.dataset.message);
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

  appMain.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();

    switch (form.dataset.form) {
      case 'login':
        handleLoginSubmit(form);
        break;
      case 'register':
        handleRegisterSubmit(form);
        break;
      case 'verify':
        handleVerifySubmit(form);
        break;
      case 'personal-details':
        handlePersonalDetailsSubmit(form);
        break;
      case 'pin-creation':
        handlePinCreationSubmit(form);
        break;
      case 'forgot-pin':
        handleForgotPinSubmit(form);
        break;
      case 'booking-patient':
        handleBookingPatient(form);
        break;
      case 'booking-details':
        handleBookingDetails(form);
        break;
      case 'booking-confirm':
        confirmBooking(form);
        break;
      case 'edit-profile':
        handleEditProfile(form);
        break;
      case 'family-add':
        handleFamilyAdd(form);
        break;
      case 'family-register':
        handleFamilyRegister(form);
        break;
      default:
        break;
    }
  });

  appMain.addEventListener('change', (event) => {
    const bookingFor = event.target.closest('input[name="bookingFor"]');
    if (bookingFor && bookingDraft) {
      bookingDraft.bookingFor = bookingFor.value;
      const relation = $('#bookingRelationField');
      if (relation) relation.hidden = bookingFor.value === 'myself';
      return;
    }

    const setting = event.target.closest('[data-setting]');
    if (setting) {
      state.settings[setting.dataset.setting] = setting.checked;
      saveState();
      showToast('Notification preferences updated.');
    }
  });

  appMain.addEventListener('input', (event) => {
    const otp = event.target.closest('#otpRow input');
    if (!otp) return;
    const digits = otp.value.replace(/\D/g, '');
    otp.value = digits.slice(-1);
    if (otp.value && otp.nextElementSibling) otp.nextElementSibling.focus();
  });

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
      return;
    }

    if (form.dataset.form === 'change-password') {
      const data = new FormData(form);
      const password = String(data.get('password') || '');
      const confirm = String(data.get('confirm') || '');
      const current = String(data.get('current') || '');
      const error = $('[data-error="password"]', form);
      error.textContent = '';

      if (!current) {
        error.textContent = 'Please enter your current password.';
        return;
      }
      if (password.length < 6) {
        error.textContent = 'Use at least 6 characters for your new password.';
        return;
      }
      if (password !== confirm) {
        error.textContent = 'Your new passwords do not match.';
        return;
      }

      closeSheet(true);
      showToast('Your password has been updated.');
      return;
    }

    if (form.dataset.form === 'delete-account') {
      const data = new FormData(form);
      const confirmed = data.get('confirmDelete');
      const error = $('[data-error="delete-account"]', form);
      error.textContent = '';

      if (!confirmed) {
        error.textContent = 'Please confirm that you want to delete your data.';
        return;
      }

      deleteAccountData();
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
    enhancePasswordFields();

    renderHome();
    renderFamily();
    renderNotifications();
    renderServices();
    renderRecords();
    renderAppointments();
    renderProfile();

    const initial = location.hash.replace('#', '');
    const startScreen = SCREENS.includes(initial)
      ? initial
      : (state.auth.signedIn ? 'home' : 'splash');
    navigate(startScreen, { initial: true });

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
