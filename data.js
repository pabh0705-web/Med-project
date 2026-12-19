/**
 * DentSmart Dental Clinic - Ma'lumotlar bazasi va Yordamchi Funksiyalar
 */

const STORAGE_KEY = 'dentsmart_app_data_v1';
const AUTH_KEY = 'dentsmart_auth_session';
const USERS_KEY = 'dentsmart_users_v1';

// Foydalanuvchilar (har kim o'z login/parolini yaratadi)
const DEFAULT_USERS = [
  { id: 'USR-001', username: 'admin', password: 'dentsmart', fullName: 'Admin Shifokor', role: 'admin', createdAt: '2026-01-01' }
];

class UserStorage {
  static load() {
    try {
      const stored = localStorage.getItem(USERS_KEY);
      if (stored) {
        const users = JSON.parse(stored);
        if (Array.isArray(users) && users.length > 0) return users;
      }
    } catch (e) {
      console.error('Users yuklashda xatolik:', e);
    }
    this.save(DEFAULT_USERS);
    return JSON.parse(JSON.stringify(DEFAULT_USERS));
  }

  static save(users) {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      return true;
    } catch (e) {
      console.error('Users saqlashda xatolik:', e);
      return false;
    }
  }

  static findByUsername(username) {
    const users = this.load();
    return users.find(u => u.username.toLowerCase() === (username || '').toLowerCase().trim());
  }

  static register(username, password, fullName) {
    const users = this.load();
    const uname = (username || '').trim();
    if (!uname || uname.length < 3) return { ok: false, msg: "Login kamida 3 ta belgidan iborat bo'lishi kerak" };
    if (!password || password.length < 4) return { ok: false, msg: "Parol kamida 4 ta belgidan iborat bo'lishi kerak" };
    if (this.findByUsername(uname)) return { ok: false, msg: "Bu login band! Boshqa login tanlang" };
    const newUser = {
      id: 'USR-' + String(users.length + 1).padStart(3, '0'),
      username: uname,
      password: password,
      fullName: (fullName || uname).trim(),
      role: 'user',
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.push(newUser);
    this.save(users);
    return { ok: true, msg: "Ro'yxatdan o'tdingiz! Endi kiring", user: newUser };
  }

  static authenticate(username, password) {
    const user = this.findByUsername(username);
    if (!user) return null;
    if (user.password !== password) return null;
    return user;
  }
}

// Standart 32 ta tish (FDI xalqaro tish nomeratsiyasi)
const DEFAULT_TEETH_KEYS = [
  // Yuqori o'ng jag' (Quadrant 1)
  18, 17, 16, 15, 14, 13, 12, 11,
  // Yuqori chap jag' (Quadrant 2)
  21, 22, 23, 24, 25, 26, 27, 28,
  // Pastki o'ng jag' (Quadrant 4)
  48, 47, 46, 45, 44, 43, 42, 41,
  // Pastki chap jag' (Quadrant 3)
  31, 32, 33, 34, 35, 36, 37, 38
];

const TOOTH_NAMES = {
  18: "Yuqori o'ng 3-katta oziq (Aql tishi)",
  17: "Yuqori o'ng 2-katta oziq",
  16: "Yuqori o'ng 1-katta oziq",
  15: "Yuqori o'ng 2-kichik oziq",
  14: "Yuqori o'ng 1-kichik oziq",
  13: "Yuqori o'ng qoziq tish",
  12: "Yuqori o'ng yon kurak tish",
  11: "Yuqori o'ng markaziy kurak tish",

  21: "Yuqori chap markaziy kurak tish",
  22: "Yuqori chap yon kurak tish",
  23: "Yuqori chap qoziq tish",
  24: "Yuqori chap 1-kichik oziq",
  25: "Yuqori chap 2-kichik oziq",
  26: "Yuqori chap 1-katta oziq",
  27: "Yuqori chap 2-katta oziq",
  28: "Yuqori chap 3-katta oziq (Aql tishi)",

  48: "Pastki o'ng 3-katta oziq (Aql tishi)",
  47: "Pastki o'ng 2-katta oziq",
  46: "Pastki o'ng 1-katta oziq",
  45: "Pastki o'ng 2-kichik oziq",
  44: "Pastki o'ng 1-kichik oziq",
  43: "Pastki o'ng qoziq tish",
  42: "Pastki o'ng yon kurak tish",
  41: "Pastki o'ng markaziy kurak tish",

  31: "Pastki chap markaziy kurak tish",
  32: "Pastki chap yon kurak tish",
  33: "Pastki chap qoziq tish",
  34: "Pastki chap 1-kichik oziq",
  35: "Pastki chap 2-kichik oziq",
  36: "Pastki chap 1-katta oziq",
  37: "Pastki chap 2-katta oziq",
  38: "Pastki chap 3-katta oziq (Aql tishi)"
};

const TOOTH_STATUSES = {
  healthy: { label: "Sog'lom", color: "#10b981", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  caries: { label: "Karies", color: "#ef4444", badge: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400" },
  filled: { label: "Plomba qilingan", color: "#0284c7", badge: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400" },
  pulpitis: { label: "Pulpit / Kanal", color: "#f97316", badge: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  crown: { label: "Qoplama (Koronka)", color: "#eab308", badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  implant: { label: "Implant", color: "#8b5cf6", badge: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" },
  extracted: { label: "Olib tashlangan", color: "#64748b", badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300" }
};

// Yangi bemor uchun bo'sh tishlar xaritasi yaratish
function generateEmptyTeeth() {
  const teeth = {};
  DEFAULT_TEETH_KEYS.forEach(num => {
    teeth[num] = {
      status: 'healthy',
      diagnosis: '',
      treatment: '',
      price: 0,
      updatedAt: null
    };
  });
  return teeth;
}

// Boshlang'ich Namunaviy Ma'lumotlar
const INITIAL_DATA = {
  clinic: {
    name: "DentSmart Zamonaviy Stomatologiya",
    slogan: "Sizning tabassumingiz - bizning mas'uliyatimiz",
    phone: "+998 71 200 45 45",
    mobile: "+998 90 999 00 11",
    address: "Toshkent shahri, Chilonzor tumani, Bunyodkor shoh ko'chasi, 28-uy",
    landmark: "Mirzo Ulug'bek metrosi yonida",
    workingHours: "08:30 - 20:00 (Dush - Shan)",
    email: "info@dentsmart.uz",
    website: "www.dentsmart.uz"
  },
  doctors: [
    {
      id: "DOC-101",
      name: "Dr. Jasur Aliyev",
      specialty: "Bosh shifokor, Jarroh-Implantolog",
      phone: "+998 90 111 22 33",
      experience: "14 yil",
      room: "1-kabinet",
      avatar: "👨‍⚕️",
      workingDays: "Dush, Chor, Juma",
      rating: 4.9,
      patientsCount: 1420
    },
    {
      id: "DOC-102",
      name: "Dr. Nilufar Karimova",
      specialty: "Ortodont (Breketlar va Elaynerlar)",
      phone: "+998 93 222 33 44",
      experience: "9 yil",
      room: "2-kabinet",
      avatar: "👩‍⚕️",
      workingDays: "Dush, Sesh, Pay, Shan",
      rating: 4.8,
      patientsCount: 980
    },
    {
      id: "DOC-103",
      name: "Dr. Sardor Rustamov",
      specialty: "Terapevt-Endodont (Estetik restavratsiya)",
      phone: "+998 97 333 44 55",
      experience: "8 yil",
      room: "3-kabinet",
      avatar: "👨‍⚕️",
      workingDays: "Har kuni",
      rating: 4.9,
      patientsCount: 1150
    },
    {
      id: "DOC-104",
      name: "Dr. Madina Usmonova",
      specialty: "Bolalar stomatologi va Gigiyenist",
      phone: "+998 94 444 55 66",
      experience: "6 yil",
      room: "4-kabinet",
      avatar: "👩‍⚕️",
      workingDays: "Sesh, Pay, Shan",
      rating: 4.7,
      patientsCount: 760
    }
  ],
  services: [
    { id: "SRV-01", name: "Birlamchi ko'rik va konsultatsiya", category: "Diagnostika", price: 50000, duration: 20, desc: "Shifokor ko'rigi, tishlar xaritasini tuzish" },
    { id: "SRV-02", name: "Raqamli viziografiya (Rentgen 1 tish)", category: "Diagnostika", price: 40000, duration: 10, desc: "Yuqori aniqlikdagi tish rentgen surati" },
    { id: "SRV-03", name: "Fotopolimer plomba (Yengil karies)", category: "Terapiya", price: 250000, duration: 40, desc: "Germaniya materiali, anatomik shakl berish" },
    { id: "SRV-04", name: "Chuqur karies va estetik restavratsiya", category: "Terapiya", price: 350000, duration: 50, desc: "Tish rangi va tabiiy yaltirashiga mos restavratsiya" },
    { id: "SRV-05", name: "Ildiz kanalini davolash (1 kanal / Endodontiya)", category: "Terapiya", price: 200000, duration: 45, desc: "Mexanik va antiseptik ishlov berish, guta-percha plomba" },
    { id: "SRV-06", name: "Tish sug'urish (Oddiy)", category: "Xirurgiya", price: 150000, duration: 30, desc: "Zamonaviy og'riqsizlantirish bilan" },
    { id: "SRV-07", name: "Aql tishini murakkab jarrohlik olish", category: "Xirurgiya", price: 450000, duration: 60, desc: "Retensiyalangan / yotgan aql tishlarini olish" },
    { id: "SRV-08", name: "Professional Air-Flow tozalash va tosh olish", category: "Gigiyena", price: 300000, duration: 40, desc: "Ultratrovush skaler va soda bilan tozalash, sayqallash" },
    { id: "SRV-09", name: "Klinik lazerli oqartirish (Zoom 4)", category: "Estetika", price: 1200000, duration: 60, desc: "3-8 tongacha xavfsiz va uzoq muddatli oqartirish" },
    { id: "SRV-10", name: "Zirkoniy dioksid qoplama (1 tish)", category: "Ortopediya", price: 1100000, duration: 45, desc: "Metallik asoslarsiz tabiiy shaffoflik va mustahkamlik" },
    { id: "SRV-11", name: "Metall-keramika qoplama (1 tish)", category: "Ortopediya", price: 650000, duration: 45, desc: "Standart mustahkam protezlash" },
    { id: "SRV-12", name: "Dental implantatsiya (Osstem, Koreya)", category: "Implantologiya", price: 3500000, duration: 60, desc: "Jarrohlik o'rnatish, choklar va keyingi nazorat bilan" },
    { id: "SRV-13", name: "Metall breket tizimi (1 ta jag')", category: "Ortodontiya", price: 2800000, duration: 60, desc: "Tish qatorini to'g'irlash klassik tizimi" },
    { id: "SRV-14", name: "Keramik / Safir breket (1 ta jag')", category: "Ortodontiya", price: 4500000, duration: 60, desc: "Ko'rinmas estetik qulflar" }
  ],
  patients: [
    {
      id: "PAT-001",
      name: "Alisher Vohidov",
      phone: "+998 90 123 45 67",
      birthDate: "1990-05-14",
      gender: "erkak",
      address: "Toshkent sh., Yunusobod 11-mavze",
      allergies: "Yo'q",
      bloodGroup: "A (II) Rh+",
      notes: "Doimiy mijoz. Og'riqqa sezuvchan, kuchliroq anesteziya talab qiladi.",
      createdAt: "2026-08-10",
      totalPaid: 1600000,
      balance: 0,
      teeth: (function() {
        const t = generateEmptyTeeth();
        t[16] = { status: 'filled', diagnosis: "O'rtacha karies", treatment: "Fotopolimer plomba", price: 250000, updatedAt: "2026-08-12" };
        t[26] = { status: 'filled', diagnosis: "O'rtacha karies", treatment: "Fotopolimer plomba", price: 250000, updatedAt: "2026-08-12" };
        t[46] = { status: 'caries', diagnosis: "Chuqur karies", treatment: "Plombalash rejalashtirildi", price: 350000, updatedAt: "2026-09-20" };
        t[48] = { status: 'extracted', diagnosis: "Distopiya aql tishi", treatment: "Jarrohlik yo'li bilan olindi", price: 450000, updatedAt: "2026-08-25" };
        t[36] = { status: 'crown', diagnosis: "Defekt", treatment: "Zirkoniy qoplama", price: 1100000, updatedAt: "2026-09-01" };
        return t;
      })()
    },
    {
      id: "PAT-002",
      name: "Gulnoza Rahimova",
      phone: "+998 93 456 78 90",
      birthDate: "1996-11-20",
      gender: "ayol",
      address: "Toshkent sh., Chilonzor 5-mavze",
      allergies: "Penitsillin guruhiga allergiya bor!",
      bloodGroup: "B (III) Rh+",
      notes: "Tishlarni oqartirish va estetik plomba qilgan.",
      createdAt: "2026-09-01",
      totalPaid: 1500000,
      balance: 0,
      teeth: (function() {
        const t = generateEmptyTeeth();
        t[11] = { status: 'filled', diagnosis: "Old tish emal defekti", treatment: "Badiiy restavratsiya", price: 350000, updatedAt: "2026-09-05" };
        t[21] = { status: 'filled', diagnosis: "Old tish emal defekti", treatment: "Badiiy restavratsiya", price: 350000, updatedAt: "2026-09-05" };
        t[37] = { status: 'caries', diagnosis: "Karies", treatment: "Karies davolash rejalashtirilmoqda", price: 250000, updatedAt: "2026-09-22" };
        return t;
      })()
    },
    {
      id: "PAT-003",
      name: "Bobur Mahmudov",
      phone: "+998 97 888 12 34",
      birthDate: "1982-03-08",
      gender: "erkak",
      address: "Toshkent sh., Mirzo Ulug'bek tumani",
      allergies: "Yo'q",
      bloodGroup: "O (I) Rh+",
      notes: "Implantatsiya boshlangan. 46-tish o'rniga implant o'rnatildi.",
      createdAt: "2026-09-12",
      totalPaid: 3500000,
      balance: 0,
      teeth: (function() {
        const t = generateEmptyTeeth();
        t[46] = { status: 'implant', diagnosis: "Adentiya (tish yo'qligi)", treatment: "Osstem implant qo'yildi", price: 3500000, updatedAt: "2026-09-15" };
        t[36] = { status: 'pulpitis', diagnosis: "Surunkali pulpit", treatment: "Kanal davolash bosqichida", price: 400000, updatedAt: "2026-09-22" };
        return t;
      })()
    },
    {
      id: "PAT-004",
      name: "Shahlo Karimova",
      phone: "+998 94 333 44 55",
      birthDate: "2002-07-19",
      gender: "ayol",
      address: "Toshkent sh., Shayxontohur tumani",
      allergies: "Yo'q",
      bloodGroup: "AB (IV) Rh+",
      notes: "Breket davolanishi bosqichida (Dr. Nilufar Karimova nazoratida).",
      createdAt: "2026-08-01",
      totalPaid: 4500000,
      balance: 500000,
      teeth: (function() {
        const t = generateEmptyTeeth();
        return t;
      })()
    },
    {
      id: "PAT-005",
      name: "Umidbek Shokirov",
      phone: "+998 91 777 99 00",
      birthDate: "1975-01-30",
      gender: "erkak",
      address: "Toshkent viloyati, Zangiota",
      allergies: "Lidokainga ta'sirchan",
      bloodGroup: "A (II) Rh-",
      notes: "Ko'prik protez o'rnatish rejalashtirilmoqda.",
      createdAt: "2026-09-18",
      totalPaid: 300000,
      balance: 0,
      teeth: generateEmptyTeeth()
    }
  ],
  appointments: [
    {
      id: "APT-1001",
      patientId: "PAT-001",
      patientName: "Alisher Vohidov",
      patientPhone: "+998 90 123 45 67",
      doctorId: "DOC-103",
      doctorName: "Dr. Sardor Rustamov",
      serviceId: "SRV-04",
      serviceName: "Chuqur karies va estetik restavratsiya",
      date: "2026-09-23",
      time: "14:30",
      status: "in-progress",
      notes: "46-tishni plombalash",
      price: 350000
    },
    {
      id: "APT-1002",
      patientId: "PAT-002",
      patientName: "Gulnoza Rahimova",
      patientPhone: "+998 93 456 78 90",
      doctorId: "DOC-103",
      doctorName: "Dr. Sardor Rustamov",
      serviceId: "SRV-03",
      serviceName: "Fotopolimer plomba (Yengil karies)",
      date: "2026-09-23",
      time: "16:00",
      status: "pending",
      notes: "37-tish ko'rigi va plomba",
      price: 250000
    },
    {
      id: "APT-1003",
      patientId: "PAT-003",
      patientName: "Bobur Mahmudov",
      patientPhone: "+998 97 888 12 34",
      doctorId: "DOC-101",
      doctorName: "Dr. Jasur Aliyev",
      serviceId: "SRV-05",
      serviceName: "Ildiz kanalini davolash (1 kanal / Endodontiya)",
      date: "2026-09-23",
      time: "17:30",
      status: "pending",
      notes: "Kanal dorisini almashtirish va yakuniy plomba",
      price: 200000
    },
    {
      id: "APT-1004",
      patientId: "PAT-004",
      patientName: "Shahlo Karimova",
      patientPhone: "+998 94 333 44 55",
      doctorId: "DOC-102",
      doctorName: "Dr. Nilufar Karimova",
      serviceId: "SRV-13",
      serviceName: "Metall breket tizimi (1 ta jag')",
      date: "2026-09-24",
      time: "11:00",
      status: "pending",
      notes: "Breket dugasini almashtirish va faollashtirish",
      price: 150000
    },
    {
      id: "APT-1005",
      patientId: "PAT-005",
      patientName: "Umidbek Shokirov",
      patientPhone: "+998 91 777 99 00",
      doctorId: "DOC-101",
      doctorName: "Dr. Jasur Aliyev",
      serviceId: "SRV-01",
      serviceName: "Birlamchi ko'rik va konsultatsiya",
      date: "2026-09-24",
      time: "15:00",
      status: "pending",
      notes: "Protezlash bo'yicha diagnostik maslahat",
      price: 50000
    },
    {
      id: "APT-1006",
      patientId: "PAT-001",
      patientName: "Alisher Vohidov",
      patientPhone: "+998 90 123 45 67",
      doctorId: "DOC-101",
      doctorName: "Dr. Jasur Aliyev",
      serviceId: "SRV-07",
      serviceName: "Aql tishini murakkab jarrohlik olish",
      date: "2026-08-25",
      time: "10:00",
      status: "completed",
      notes: "48-tish muvaffaqiyatli olindi",
      price: 450000
    }
  ],
  transactions: [
    {
      id: "TRX-2001",
      patientId: "PAT-003",
      patientName: "Bobur Mahmudov",
      serviceName: "Dental implantatsiya (Osstem, Koreya)",
      amount: 3500000,
      paymentMethod: "Plastik karta (Uzcard/Humo)",
      date: "2026-09-15 11:45",
      doctorName: "Dr. Jasur Aliyev",
      receiptNumber: "CHK-90412"
    },
    {
      id: "TRX-2002",
      patientId: "PAT-001",
      patientName: "Alisher Vohidov",
      serviceName: "Aql tishini murakkab jarrohlik olish",
      amount: 450000,
      paymentMethod: "Naqd pul",
      date: "2026-08-25 11:20",
      doctorName: "Dr. Jasur Aliyev",
      receiptNumber: "CHK-90411"
    },
    {
      id: "TRX-2003",
      patientId: "PAT-002",
      patientName: "Gulnoza Rahimova",
      serviceName: "Badiiy restavratsiya (2 ta tish)",
      amount: 700000,
      paymentMethod: "Payme / Click",
      date: "2026-09-05 16:30",
      doctorName: "Dr. Sardor Rustamov",
      receiptNumber: "CHK-90410"
    },
    {
      id: "TRX-2004",
      patientId: "PAT-004",
      patientName: "Shahlo Karimova",
      serviceName: "Keramik breket o'rnatish (Boshlang'ich)",
      amount: 4000000,
      paymentMethod: "Payme / Click",
      date: "2026-08-01 14:00",
      doctorName: "Dr. Nilufar Karimova",
      receiptNumber: "CHK-90409"
    }
  ]
};

// Storage Manager
class DentalStorage {
  static load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error("Storage yuklashda xatolik:", e);
    }
    this.save(INITIAL_DATA);
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  static save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error("Storage saqlashda xatolik:", e);
      return false;
    }
  }

  static reset() {
    localStorage.removeItem(STORAGE_KEY);
    return this.load();
  }

  static exportJSON() {
    const data = this.load();
    const str = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", str);
    downloadAnchor.setAttribute("download", `dentsmart_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  static importJSON(file, callback) {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.clinic && parsed.patients && parsed.doctors) {
          DentalStorage.save(parsed);
          callback(true, "Baza muvaffaqiyatli tiklandi!");
        } else {
          callback(false, "Fayl formati noto'g'ri!");
        }
      } catch (err) {
        callback(false, "JSON faylni o'qishda xatolik!");
      }
    };
    reader.readAsText(file);
  }
}

// Formatlash yordamchilari
function formatMoney(amount) {
  if (typeof amount !== 'number') {
    amount = parseFloat(amount) || 0;
  }
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return dateStr;
}

// Tovush effektlari (Web Audio API orqali hech qanday tashqi audio fayllarsiz!)
const DentalAudio = {
  ctx: null,
  enabled: true,
  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },
  playClick() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch (e) {}
  },
  playSuccess() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.35);
    } catch (e) {}
  }
};
