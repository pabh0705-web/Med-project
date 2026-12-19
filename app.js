/**
 * DentSmart Dental Clinic - Asosiy Dastur Mantiqi (App Engine)
 */

class DentSmartApp {
  constructor() {
    this.activeTab = 'dashboard';
    this.selectedPatientId = null;
    this.selectedOdontogramPatientId = null;
    this.currentEditingTooth = null;
    this.odontogramRenderer = null;
    this.patientModalOdontogram = null;
    this.charts = {};
    this.isAuthenticated = false;
    this.currentUser = null;

    // Avval auth tugmalarini ulash (login ishlashi uchun)
    this.initTheme();
    this.bindAuthEvents();

    try {
      this.data = DentalStorage.load();
    } catch (e) {
      console.error(e);
      this.data = { clinic: {}, patients: [], doctors: [], services: [], appointments: [], transactions: [] };
    }

    this.checkAuth();
  }

  bindAuthEvents() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }
    const regForm = document.getElementById('register-form');
    if (regForm) {
      regForm.addEventListener('submit', (e) => this.handleRegister(e));
    }
    const tabLogin = document.getElementById('auth-tab-login');
    const tabReg = document.getElementById('auth-tab-register');
    if (tabLogin) tabLogin.addEventListener('click', () => this.switchAuthTab('login'));
    if (tabReg) tabReg.addEventListener('click', () => this.switchAuthTab('register'));
  }

  // ========== LOGIN / AUTH (har bir odam o'z login/parolini yaratadi) ==========
  checkAuth() {
    const session = localStorage.getItem(AUTH_KEY);
    if (session) {
      try {
        const parsed = JSON.parse(session);
        if (parsed && parsed.username) {
          this.currentUser = parsed;
          this.isAuthenticated = true;
          this.showApp();
          return;
        }
      } catch (e) {}
    }
    this.showLogin();
  }

  showLogin() {
    const loginScreen = document.getElementById('login-screen');
    const appRoot = document.getElementById('app-root');
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (appRoot) appRoot.classList.add('hidden');
    this.switchAuthTab('login');
  }

  showApp() {
    const loginScreen = document.getElementById('login-screen');
    const appRoot = document.getElementById('app-root');
    if (loginScreen) loginScreen.classList.add('hidden');
    if (appRoot) appRoot.classList.remove('hidden');
    this.updateHeaderUser();
    this.bindEvents();
    this.initViews();
  }

  updateHeaderUser() {
    if (!this.currentUser) return;
    const nameEl = document.querySelector('.user-display-name');
    const roleEl = document.querySelector('.user-display-role');
    if (nameEl) nameEl.textContent = this.currentUser.fullName || this.currentUser.username;
    if (roleEl) roleEl.textContent = this.currentUser.role === 'admin' ? 'Administrator' : 'Foydalanuvchi';
  }

  switchAuthTab(tab) {
    const loginPanel = document.getElementById('auth-login-panel');
    const regPanel = document.getElementById('auth-register-panel');
    const tabLogin = document.getElementById('auth-tab-login');
    const tabReg = document.getElementById('auth-tab-register');
    if (!loginPanel || !regPanel) return;

    if (tab === 'register') {
      loginPanel.classList.add('hidden');
      loginPanel.style.display = 'none';
      regPanel.classList.remove('hidden');
      regPanel.style.display = 'block';
      if (tabLogin) {
        tabLogin.classList.remove('border-sky-500', 'text-sky-600', 'font-bold');
        tabLogin.classList.add('border-transparent', 'text-slate-500');
      }
      if (tabReg) {
        tabReg.classList.remove('border-transparent', 'text-slate-500');
        tabReg.classList.add('border-sky-500', 'text-sky-600', 'font-bold');
      }
    } else {
      regPanel.classList.add('hidden');
      regPanel.style.display = 'none';
      loginPanel.classList.remove('hidden');
      loginPanel.style.display = 'block';
      if (tabReg) {
        tabReg.classList.remove('border-sky-500', 'text-sky-600', 'font-bold');
        tabReg.classList.add('border-transparent', 'text-slate-500');
      }
      if (tabLogin) {
        tabLogin.classList.remove('border-transparent', 'text-slate-500');
        tabLogin.classList.add('border-sky-500', 'text-sky-600', 'font-bold');
      }
    }
    const errL = document.getElementById('login-error');
    const errR = document.getElementById('register-error');
    if (errL) { errL.classList.remove('show'); errL.textContent = ''; }
    if (errR) { errR.classList.remove('show'); errR.textContent = ''; }
  }

  handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    const user = UserStorage.authenticate(username, password);
    if (user) {
      const session = { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      this.currentUser = session;
      this.isAuthenticated = true;
      if (errorEl) errorEl.classList.remove('show');
      DentalAudio.playSuccess();
      this.showApp();
      this.showToast("Xush kelibsiz, " + (user.fullName || user.username) + "!", "success");
    } else {
      if (errorEl) {
        errorEl.textContent = "Login yoki parol noto'g'ri!";
        errorEl.classList.add('show');
      }
      DentalAudio.playClick();
    }
  }

  handleRegister(e) {
    e.preventDefault();
    const fullName = document.getElementById('reg-fullname').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const password2 = document.getElementById('reg-password2').value;
    const errorEl = document.getElementById('register-error');

    if (password !== password2) {
      if (errorEl) {
        errorEl.textContent = "Parollar mos kelmaydi!";
        errorEl.classList.add('show');
      }
      return;
    }

    const result = UserStorage.register(username, password, fullName);
    if (result.ok) {
      if (errorEl) errorEl.classList.remove('show');
      DentalAudio.playSuccess();
      this.showToast(result.msg, "success");
      // Avtomatik login
      document.getElementById('login-username').value = username;
      document.getElementById('login-password').value = password;
      this.switchAuthTab('login');
      // To'g'ridan-to'g'ri kirish
      const user = UserStorage.authenticate(username, password);
      if (user) {
        const session = { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
        localStorage.setItem(AUTH_KEY, JSON.stringify(session));
        this.currentUser = session;
        this.isAuthenticated = true;
        this.showApp();
        this.showToast("Xush kelibsiz, " + (user.fullName || user.username) + "!", "success");
      }
    } else {
      if (errorEl) {
        errorEl.textContent = result.msg;
        errorEl.classList.add('show');
      }
      DentalAudio.playClick();
    }
  }

  logout() {
    DentalAudio.playClick();
    localStorage.removeItem(AUTH_KEY);
    this.isAuthenticated = false;
    this.currentUser = null;
    this.showLogin();
    const u = document.getElementById('login-username');
    const p = document.getElementById('login-password');
    if (u) u.value = '';
    if (p) p.value = '';
    const errorEl = document.getElementById('login-error');
    if (errorEl) errorEl.classList.remove('show');
  }

  // Mavzuni yuklash va boshqarish (Dark/Light Mode)
  initTheme() {
    const savedTheme = localStorage.getItem('dentsmart_theme') || 'light';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  toggleTheme() {
    DentalAudio.playClick();
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('dentsmart_theme', isDark ? 'dark' : 'light');
    this.showToast(isDark ? "Tungi rejim yoqildi" : "Kunduzgi rejim yoqildi", "info");
    if (this.activeTab === 'dashboard') {
      this.renderCharts();
    }
  }

  // Bildirishnoma (Toast notification)
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const bgColors = {
      success: 'bg-emerald-600 text-white shadow-emerald-600/30',
      error: 'bg-rose-600 text-white shadow-rose-600/30',
      warning: 'bg-amber-600 text-white shadow-amber-600/30',
      info: 'bg-sky-600 text-white shadow-sky-600/30'
    };
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-triangle-exclamation',
      warning: 'fa-circle-exclamation',
      info: 'fa-circle-info'
    };

    toast.className = `flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg transform transition-all duration-300 translate-y-4 opacity-0 text-sm font-medium ${bgColors[type] || bgColors.info}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info} text-lg"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
    });

    setTimeout(() => {
      toast.classList.add('translate-y-4', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // Hodisalarni ulash
  bindEvents() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // Register form
    const regForm = document.getElementById('register-form');
    if (regForm) {
      regForm.addEventListener('submit', (e) => this.handleRegister(e));
    }

    // Auth tabs
    const tabLogin = document.getElementById('auth-tab-login');
    const tabReg = document.getElementById('auth-tab-register');
    if (tabLogin) tabLogin.addEventListener('click', () => this.switchAuthTab('login'));
    if (tabReg) tabReg.addEventListener('click', () => this.switchAuthTab('register'));

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.logout());
    }

    // Navigatsiya tugmalari
    document.querySelectorAll('[data-tab-target]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = btn.getAttribute('data-tab-target');
        this.switchTab(tab);
      });
    });

    // Theme toggle
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => this.toggleTheme());
    }

    // Ovoz toggle
    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        DentalAudio.enabled = !DentalAudio.enabled;
        soundBtn.innerHTML = DentalAudio.enabled 
          ? `<i class="fa-solid fa-volume-high text-sky-500"></i>` 
          : `<i class="fa-solid fa-volume-xmark text-slate-400"></i>`;
        this.showToast(DentalAudio.enabled ? "Ovozlar yoqildi" : "Ovozlar o'chirildi", "info");
      });
    }

    // Mobil menyu tugmasi
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('app-sidebar');
    if (mobileMenuBtn && sidebar) {
      mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('-translate-x-full');
      });
    }

    // Global qidiruv (Ctrl + K)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) searchInput.focus();
      }
    });

    const globalSearch = document.getElementById('global-search-input');
    if (globalSearch) {
      globalSearch.addEventListener('input', (e) => this.handleGlobalSearch(e.target.value));
    }
  }

  // Tabni almashtirish
  switchTab(tabName) {
    DentalAudio.playClick();
    this.activeTab = tabName;

    document.querySelectorAll('[data-tab-target]').forEach(btn => {
      const target = btn.getAttribute('data-tab-target');
      if (target === tabName) {
        btn.classList.add('bg-sky-50', 'text-sky-600', 'dark:bg-sky-950/50', 'dark:text-sky-400', 'font-semibold');
        btn.classList.remove('text-slate-600', 'dark:text-slate-400');
      } else {
        btn.classList.remove('bg-sky-50', 'text-sky-600', 'dark:bg-sky-950/50', 'dark:text-sky-400', 'font-semibold');
        btn.classList.add('text-slate-600', 'dark:text-slate-400');
      }
    });

    document.querySelectorAll('.tab-view').forEach(view => {
      view.classList.add('hidden');
    });

    const targetView = document.getElementById(`view-${tabName}`);
    if (targetView) {
      targetView.classList.remove('hidden');
      targetView.classList.add('animate-fade-in');
    }

    const sidebar = document.getElementById('app-sidebar');
    if (sidebar && window.innerWidth < 1024) {
      sidebar.classList.add('-translate-x-full');
    }

    this.renderActiveView();
  }

  renderActiveView() {
    switch (this.activeTab) {
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'patients':
        this.renderPatientsList();
        break;
      case 'appointments':
        this.renderAppointmentsList();
        break;
      case 'odontogram':
        this.renderOdontogramView();
        break;
      case 'services':
        this.renderServicesList();
        break;
      case 'billing':
        this.renderBillingView();
        break;
      case 'doctors':
        this.renderDoctorsList();
        break;
      case 'booking':
        this.renderBookingPortal();
        break;
      case 'settings':
        this.renderSettingsView();
        break;
    }
  }

  initViews() {
    this.switchTab('dashboard');
  }

  // ==========================================
  // 1. DASHBOARD OVERVIEW
  // ==========================================
  renderDashboard() {
    const today = new Date().toISOString().slice(0, 10);
    const todayAppointments = this.data.appointments.filter(a => a.date === today);
    const totalPatients = this.data.patients.length;
    
    const totalRevenue = this.data.transactions.reduce((sum, t) => sum + (t.amount || 0), 0);

    let treatedTeethCount = 0;
    this.data.patients.forEach(p => {
      if (p.teeth) {
        Object.values(p.teeth).forEach(t => {
          if (['filled', 'crown', 'implant'].includes(t.status)) {
            treatedTeethCount++;
          }
        });
      }
    });

    const statPatients = document.getElementById('dash-stat-patients');
    const statAptToday = document.getElementById('dash-stat-today-apt');
    const statRevenue = document.getElementById('dash-stat-revenue');
    const statTreatedTeeth = document.getElementById('dash-stat-treated-teeth');

    if (statPatients) statPatients.innerText = totalPatients;
    if (statAptToday) statAptToday.innerText = todayAppointments.length;
    if (statRevenue) statRevenue.innerText = formatMoney(totalRevenue);
    if (statTreatedTeeth) statTreatedTeeth.innerText = treatedTeethCount;

    const aptTableBody = document.getElementById('dash-today-table-body');
    if (aptTableBody) {
      if (todayAppointments.length === 0) {
        aptTableBody.innerHTML = `
          <tr>
            <td colspan="5" class="py-8 text-center text-slate-400">
              <i class="fa-regular fa-calendar-check text-3xl mb-2 block"></i>
              Bugun uchun rejalashtirilgan qabullar yo'q
            </td>
          </tr>
        `;
      } else {
        aptTableBody.innerHTML = todayAppointments.map(apt => {
          let statusBadge = '';
          if (apt.status === 'in-progress') {
            statusBadge = `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300">Qabulda</span>`;
          } else if (apt.status === 'completed') {
            statusBadge = `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">Yakunlandi</span>`;
          } else if (apt.status === 'cancelled') {
            statusBadge = `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">Bekor</span>`;
          } else {
            statusBadge = `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Kutilmoqda</span>`;
          }

          return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
              <td class="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                <span class="inline-flex items-center gap-2">
                  <i class="fa-regular fa-clock text-sky-500"></i> ${apt.time}
                </span>
              </td>
              <td class="py-3 px-4">
                <div class="font-medium text-slate-800 dark:text-white">${apt.patientName}</div>
                <div class="text-xs text-slate-400">${apt.patientPhone}</div>
              </td>
              <td class="py-3 px-4 text-sm text-slate-600 dark:text-slate-300">${apt.doctorName}</td>
              <td class="py-3 px-4 text-sm text-slate-600 dark:text-slate-300">${apt.serviceName}</td>
              <td class="py-3 px-4">
                <div class="flex items-center gap-2">
                  ${statusBadge}
                  <button onclick="app.quickChangeAptStatus('${apt.id}')" title="Holatni o'zgartirish" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs">
                    <i class="fa-solid fa-arrows-rotate"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    this.renderCharts();
  }

  renderCharts() {
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? '#334155' : '#f1f5f9';

    const revenueCanvas = document.getElementById('dash-revenue-chart');
    if (revenueCanvas) {
      if (this.charts.revenue) this.charts.revenue.destroy();
      
      const ctx = revenueCanvas.getContext('2d');
      this.charts.revenue = new Chart(ctx, {
        type: 'line',
        data: {
          labels: ['Dush', 'Sesh', 'Chor', 'Pay', 'Juma', 'Shan', 'Bugun'],
          datasets: [{
            label: "Haftalik tushum (so'm)",
            data: [2100000, 3400000, 1800000, 4200000, 2900000, 5100000, 3500000],
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.1)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#0284c7',
            pointRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: {
              ticks: { color: textColor },
              grid: { display: false }
            },
            y: {
              ticks: {
                color: textColor,
                callback: (val) => (val / 1000000) + ' mln'
              },
              grid: { color: gridColor }
            }
          }
        }
      });
    }

    const servicesCanvas = document.getElementById('dash-services-chart');
    if (servicesCanvas) {
      if (this.charts.services) this.charts.services.destroy();
      
      const ctx2 = servicesCanvas.getContext('2d');
      this.charts.services = new Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: ['Terapiya', 'Implantatsiya', 'Ortodontiya', 'Xirurgiya', 'Gigiyena'],
          datasets: [{
            data: [40, 20, 15, 15, 10],
            backgroundColor: [
              '#0284c7',
              '#8b5cf6',
              '#ec4899',
              '#f97316',
              '#10b981'
            ],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, boxWidth: 12 }
            }
          },
          cutout: '70%'
        }
      });
    }
  }

  quickChangeAptStatus(aptId) {
    DentalAudio.playClick();
    const apt = this.data.appointments.find(a => a.id === aptId);
    if (!apt) return;

    const statuses = ['pending', 'in-progress', 'completed', 'cancelled'];
    const currentIdx = statuses.indexOf(apt.status);
    apt.status = statuses[(currentIdx + 1) % statuses.length];

    DentalStorage.save(this.data);
    this.showToast(`Qabul holati o'zgartirildi: ${apt.status}`, "success");
    this.renderDashboard();
    if (this.activeTab === 'appointments') {
      this.renderAppointmentsList();
    }
  }

  // ==========================================
  // 2. BEMORLAR BO'LIMI (PATIENTS)
  // ==========================================
  renderPatientsList(filteredPatients = null) {
    const list = filteredPatients || this.data.patients;
    const container = document.getElementById('patients-table-body');
    const countBadge = document.getElementById('patients-count-badge');
    if (countBadge) countBadge.innerText = `${list.length} ta bemor`;

    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="7" class="py-12 text-center text-slate-400">
            <i class="fa-solid fa-user-xmark text-4xl mb-3 block"></i>
            Hech qanday bemor topilmadi
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = list.map(pat => {
      let cariesCount = 0;
      let filledCount = 0;
      if (pat.teeth) {
        Object.values(pat.teeth).forEach(t => {
          if (t.status === 'caries') cariesCount++;
          if (t.status === 'filled') filledCount++;
        });
      }

      const balanceBadge = pat.balance > 0
        ? `<span class="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/30 px-2 py-0.5 rounded-md">Qarz: ${formatMoney(pat.balance)}</span>`
        : `<span class="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-md">To'langan</span>`;

      return `
        <tr class="hover:bg-sky-50/40 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800 cursor-pointer" onclick="app.openPatientProfile('${pat.id}')">
          <td class="py-3 px-4 font-mono text-xs text-slate-400">${pat.id}</td>
          <td class="py-3 px-4">
            <div class="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <span class="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-600 dark:text-sky-300 flex items-center justify-center font-bold text-xs">
                ${pat.name.slice(0, 1)}
              </span>
              <div>
                <div>${pat.name}</div>
                <div class="text-[11px] text-slate-400 font-normal">${pat.gender === 'ayol' ? 'Ayol' : 'Erkak'}, ${pat.birthDate || '-'}</div>
              </div>
            </div>
          </td>
          <td class="py-3 px-4 text-sm text-slate-600 dark:text-slate-300 font-medium">
            <a href="tel:${pat.phone}" class="hover:text-sky-600 hover:underline" onclick="event.stopPropagation()">
              <i class="fa-solid fa-phone text-xs text-sky-500 mr-1"></i> ${pat.phone}
            </a>
          </td>
          <td class="py-3 px-4 text-xs text-slate-500">
            <div class="flex items-center gap-2">
              <span title="Karies bor tishlar" class="flex items-center gap-1 text-rose-600 font-medium"><i class="fa-solid fa-tooth text-xs"></i> ${cariesCount}</span>
              <span title="Plombalangan tishlar" class="flex items-center gap-1 text-sky-600 font-medium"><i class="fa-solid fa-square-check text-xs"></i> ${filledCount}</span>
            </div>
          </td>
          <td class="py-3 px-4">${balanceBadge}</td>
          <td class="py-3 px-4 text-xs text-slate-400">${formatDate(pat.createdAt)}</td>
          <td class="py-3 px-4 text-right" onclick="event.stopPropagation()">
            <div class="flex items-center justify-end gap-1.5">
              <button onclick="app.openPatientProfile('${pat.id}')" title="Profil va Tishlar xaritasi" class="p-1.5 rounded-lg bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 hover:bg-sky-100">
                <i class="fa-solid fa-eye text-xs"></i>
              </button>
              <button onclick="app.openEditPatientModal('${pat.id}')" title="Tahrirlash" class="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200">
                <i class="fa-solid fa-pen text-xs"></i>
              </button>
              <button onclick="app.deletePatient('${pat.id}')" title="O'chirish" class="p-1.5 rounded-lg bg-rose-50 dark:bg-slate-800 text-rose-600 hover:bg-rose-100">
                <i class="fa-solid fa-trash text-xs"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  filterPatients(query) {
    if (!query) {
      this.renderPatientsList();
      return;
    }
    const q = query.toLowerCase().trim();
    const filtered = this.data.patients.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.id.toLowerCase().includes(q)
    );
    this.renderPatientsList(filtered);
  }

  openAddPatientModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('patient-form-modal');
    const form = document.getElementById('patient-form');
    if (!modal || !form) return;

    form.reset();
    document.getElementById('patient-form-id').value = '';
    document.getElementById('patient-modal-title').innerText = "Yangi Bemor Qo'shish";
    modal.classList.remove('hidden');
  }

  openEditPatientModal(id) {
    DentalAudio.playClick();
    const pat = this.data.patients.find(p => p.id === id);
    if (!pat) return;

    const modal = document.getElementById('patient-form-modal');
    const form = document.getElementById('patient-form');
    if (!modal || !form) return;

    document.getElementById('patient-modal-title').innerText = "Bemorni Tahrirlash";
    document.getElementById('patient-form-id').value = pat.id;
    document.getElementById('pat-form-name').value = pat.name;
    document.getElementById('pat-form-phone').value = pat.phone;
    document.getElementById('pat-form-birthdate').value = pat.birthDate || '';
    document.getElementById('pat-form-gender').value = pat.gender || 'erkak';
    document.getElementById('pat-form-address').value = pat.address || '';
    document.getElementById('pat-form-allergies').value = pat.allergies || '';
    document.getElementById('pat-form-blood').value = pat.bloodGroup || '';
    document.getElementById('pat-form-notes').value = pat.notes || '';

    modal.classList.remove('hidden');
  }

  closePatientModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('patient-form-modal');
    if (modal) modal.classList.add('hidden');
  }

  savePatientForm(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    const id = document.getElementById('patient-form-id').value;
    const name = document.getElementById('pat-form-name').value.trim();
    const phone = document.getElementById('pat-form-phone').value.trim();
    const birthDate = document.getElementById('pat-form-birthdate').value;
    const gender = document.getElementById('pat-form-gender').value;
    const address = document.getElementById('pat-form-address').value.trim();
    const allergies = document.getElementById('pat-form-allergies').value.trim();
    const bloodGroup = document.getElementById('pat-form-blood').value;
    const notes = document.getElementById('pat-form-notes').value.trim();

    if (!name || !phone) {
      this.showToast("Iltimos, ism va telefon raqamni to'ldiring!", "warning");
      return;
    }

    if (id) {
      const pat = this.data.patients.find(p => p.id === id);
      if (pat) {
        pat.name = name;
        pat.phone = phone;
        pat.birthDate = birthDate;
        pat.gender = gender;
        pat.address = address;
        pat.allergies = allergies;
        pat.bloodGroup = bloodGroup;
        pat.notes = notes;
        this.showToast("Bemor ma'lumotlari muvaffaqiyatli saqlandi!", "success");
      }
    } else {
      const newId = `PAT-00${this.data.patients.length + 1}`;
      const newPatient = {
        id: newId,
        name,
        phone,
        birthDate,
        gender,
        address,
        allergies: allergies || "Yo'q",
        bloodGroup,
        notes,
        createdAt: new Date().toISOString().slice(0, 10),
        totalPaid: 0,
        balance: 0,
        teeth: generateEmptyTeeth()
      };
      this.data.patients.unshift(newPatient);
      this.showToast("Yangi bemor bazaga qo'shildi!", "success");
      if (window.confetti) window.confetti({ particleCount: 50, spread: 60 });
    }

    DentalStorage.save(this.data);
    this.closePatientModal();
    this.renderPatientsList();
  }

  deletePatient(id) {
    DentalAudio.playClick();
    const pat = this.data.patients.find(p => p.id === id);
    if (!pat) return;

    if (confirm(`Haqiqatan ham "${pat.name}" bemorini o'chirmoqchimisiz? Barcha tishlar tarixi va qabullar o'chiriladi.`)) {
      this.data.patients = this.data.patients.filter(p => p.id !== id);
      this.data.appointments = this.data.appointments.filter(a => a.patientId !== id);
      this.data.transactions = this.data.transactions.filter(t => t.patientId !== id);
      DentalStorage.save(this.data);
      this.showToast("Bemor bazadan o'chirildi", "info");
      this.renderPatientsList();
    }
  }

  openPatientProfile(patId) {
    DentalAudio.playClick();
    const pat = this.data.patients.find(p => p.id === patId);
    if (!pat) return;

    this.selectedPatientId = patId;
    const modal = document.getElementById('patient-profile-modal');
    if (!modal) return;

    document.getElementById('prof-avatar').innerText = pat.name.slice(0, 1);
    document.getElementById('prof-name').innerText = pat.name;
    document.getElementById('prof-id').innerText = pat.id;
    document.getElementById('prof-phone').innerText = pat.phone;
    document.getElementById('prof-phone-link').setAttribute('href', `tel:${pat.phone}`);
    document.getElementById('prof-birthdate').innerText = pat.birthDate || "Ko'rsatilmagan";
    document.getElementById('prof-gender').innerText = pat.gender === 'ayol' ? 'Ayol' : 'Erkak';
    document.getElementById('prof-address').innerText = pat.address || "Ko'rsatilmagan";
    document.getElementById('prof-allergies').innerText = pat.allergies || "Yo'q";
    document.getElementById('prof-blood').innerText = pat.bloodGroup || "Aniqlanmagan";
    document.getElementById('prof-notes').innerText = pat.notes || "Qo'shimcha izohlar mavjud emas.";
    document.getElementById('prof-total-paid').innerText = formatMoney(pat.totalPaid || 0);
    document.getElementById('prof-balance').innerText = formatMoney(pat.balance || 0);

    this.patientModalOdontogram = new ToothChartRenderer('profile-odontogram-container', {
      patientTeeth: pat.teeth || generateEmptyTeeth(),
      onToothClick: (toothNum) => {
        this.openToothDiagnosisModal(pat.id, toothNum);
      }
    });
    this.patientModalOdontogram.render();

    const historyContainer = document.getElementById('prof-history-list');
    if (historyContainer) {
      const apts = this.data.appointments.filter(a => a.patientId === pat.id);
      if (apts.length === 0) {
        historyContainer.innerHTML = `<p class="text-sm text-slate-400 py-3 text-center">Hozircha qabullar tarixi yo'q</p>`;
      } else {
        historyContainer.innerHTML = apts.map(a => `
          <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div>
              <div class="font-semibold text-sm text-slate-800 dark:text-white">${a.serviceName}</div>
              <div class="text-xs text-slate-400">${a.date} | ${a.time} - ${a.doctorName}</div>
              ${a.notes ? `<div class="text-xs text-slate-500 mt-1 italic">${a.notes}</div>` : ''}
            </div>
            <div class="text-right">
              <div class="font-bold text-sm text-sky-600">${formatMoney(a.price || 0)}</div>
              <span class="text-[11px] px-2 py-0.5 rounded-full ${a.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${a.status}</span>
            </div>
          </div>
        `).join('');
      }
    }

    this.switchProfileTab('teeth');
    modal.classList.remove('hidden');
  }

  closePatientProfile() {
    DentalAudio.playClick();
    const modal = document.getElementById('patient-profile-modal');
    if (modal) modal.classList.add('hidden');
    this.selectedPatientId = null;
  }

  switchProfileTab(tabName) {
    DentalAudio.playClick();
    document.querySelectorAll('.profile-subtab').forEach(b => {
      b.classList.remove('border-sky-500', 'text-sky-600', 'font-bold');
      b.classList.add('text-slate-500', 'border-transparent');
    });
    const activeBtn = document.getElementById(`prof-tab-btn-${tabName}`);
    if (activeBtn) {
      activeBtn.classList.add('border-sky-500', 'text-sky-600', 'font-bold');
      activeBtn.classList.remove('text-slate-500', 'border-transparent');
    }

    ['teeth', 'info', 'history', 'payments'].forEach(t => {
      const el = document.getElementById(`prof-tab-${t}`);
      if (el) el.classList.add('hidden');
    });
    const target = document.getElementById(`prof-tab-${tabName}`);
    if (target) target.classList.remove('hidden');
  }

  openToothDiagnosisModal(patientId, toothNumber) {
    DentalAudio.playClick();
    const pat = this.data.patients.find(p => p.id === patientId);
    if (!pat) return;

    this.currentEditingTooth = { patientId, toothNumber };
    const toothData = pat.teeth?.[toothNumber] || { status: 'healthy', diagnosis: '', treatment: '', price: 0 };

    const modal = document.getElementById('tooth-diagnosis-modal');
    if (!modal) return;

    document.getElementById('tooth-modal-number').innerText = `${toothNumber} - ${TOOTH_NAMES[toothNumber] || 'Tish'}`;
    document.getElementById('tooth-modal-patient').innerText = pat.name;
    document.getElementById('tooth-form-status').value = toothData.status || 'healthy';
    document.getElementById('tooth-form-diagnosis').value = toothData.diagnosis || '';
    document.getElementById('tooth-form-treatment').value = toothData.treatment || '';
    document.getElementById('tooth-form-price').value = toothData.price || 0;

    const srvSelect = document.getElementById('tooth-quick-service-select');
    if (srvSelect) {
      srvSelect.innerHTML = `<option value="">-- Xizmatlar ro'yxatidan tanlash (ixtiyoriy) --</option>` +
        this.data.services.map(s => `<option value="${s.id}" data-name="${s.name}" data-price="${s.price}">[${s.category}] ${s.name} - ${formatMoney(s.price)}</option>`).join('');
      
      srvSelect.onchange = (e) => {
        const opt = e.target.selectedOptions[0];
        if (opt && opt.value) {
          document.getElementById('tooth-form-treatment').value = opt.getAttribute('data-name');
          document.getElementById('tooth-form-price').value = opt.getAttribute('data-price');
        }
      };
    }

    modal.classList.remove('hidden');
  }

  closeToothDiagnosisModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('tooth-diagnosis-modal');
    if (modal) modal.classList.add('hidden');
    this.currentEditingTooth = null;
  }

  saveToothDiagnosis(e) {
    e.preventDefault();
    if (!this.currentEditingTooth) return;

    DentalAudio.playSuccess();
    const { patientId, toothNumber } = this.currentEditingTooth;
    const pat = this.data.patients.find(p => p.id === patientId);
    if (!pat) return;

    if (!pat.teeth) pat.teeth = generateEmptyTeeth();

    const status = document.getElementById('tooth-form-status').value;
    const diagnosis = document.getElementById('tooth-form-diagnosis').value.trim();
    const treatment = document.getElementById('tooth-form-treatment').value.trim();
    const price = parseFloat(document.getElementById('tooth-form-price').value) || 0;

    pat.teeth[toothNumber] = {
      status,
      diagnosis,
      treatment,
      price,
      updatedAt: new Date().toISOString().slice(0, 10)
    };

    DentalStorage.save(this.data);
    this.showToast(`${toothNumber}-tish ma'lumotlari yangilandi!`, "success");

    this.closeToothDiagnosisModal();

    if (this.patientModalOdontogram) {
      this.patientModalOdontogram.setTeethData(pat.teeth);
    }
    if (this.odontogramRenderer && this.selectedOdontogramPatientId === patientId) {
      this.odontogramRenderer.setTeethData(pat.teeth);
    }
    this.renderPatientsList();
  }

  // ==========================================
  // 3. QABULLAR / KALENDAR BO'LIMI
  // ==========================================
  renderAppointmentsList() {
    const container = document.getElementById('appointments-list-container');
    const doctorFilter = document.getElementById('apt-filter-doctor');
    const dateFilter = document.getElementById('apt-filter-date');

    if (doctorFilter && doctorFilter.options.length <= 1) {
      doctorFilter.innerHTML = `<option value="">Barcha shifokorlar</option>` +
        this.data.doctors.map(d => `<option value="${d.id}">${d.name} (${d.specialty})</option>`).join('');
    }

    if (!container) return;

    let list = [...this.data.appointments];
    list.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    if (doctorFilter && doctorFilter.value) {
      list = list.filter(a => a.doctorId === doctorFilter.value);
    }
    if (dateFilter && dateFilter.value) {
      list = list.filter(a => a.date === dateFilter.value);
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="py-16 text-center text-slate-400">
          <i class="fa-regular fa-calendar-xmark text-4xl mb-3 block"></i>
          Belgilangan mezonlar bo'yicha qabullar topilmadi
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${list.map(apt => {
          let statusBadgeClass = "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
          let statusLabel = "Kutilmoqda";
          if (apt.status === 'in-progress') {
            statusBadgeClass = "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300";
            statusLabel = "Qabul jarayonida";
          } else if (apt.status === 'completed') {
            statusBadgeClass = "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
            statusLabel = "Yakunlandi";
          } else if (apt.status === 'cancelled') {
            statusBadgeClass = "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300";
            statusLabel = "Bekor qilindi";
          }

          return `
            <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:border-sky-300 transition-all">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusBadgeClass}">
                    <span class="w-1.5 h-1.5 rounded-full bg-current"></span> ${statusLabel}
                  </span>
                  <span class="text-xs font-mono font-bold text-slate-400">${apt.id}</span>
                </div>
                <div class="mb-3">
                  <h4 class="font-bold text-base text-slate-800 dark:text-white flex items-center justify-between">
                    <span>${apt.patientName}</span>
                  </h4>
                  <a href="tel:${apt.patientPhone}" class="text-xs text-slate-400 hover:text-sky-600 block mt-0.5">
                    <i class="fa-solid fa-phone text-[10px] text-sky-500 mr-1"></i> ${apt.patientPhone}
                  </a>
                </div>
                <div class="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl mb-3">
                  <div class="flex items-center justify-between">
                    <span class="text-slate-400"><i class="fa-regular fa-clock mr-1"></i> Vaqt:</span>
                    <span class="font-bold text-slate-700 dark:text-slate-200">${formatDate(apt.date)} soat ${apt.time}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-slate-400"><i class="fa-solid fa-user-doctor mr-1"></i> Shifokor:</span>
                    <span class="font-medium text-slate-700 dark:text-slate-200">${apt.doctorName}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-slate-400"><i class="fa-solid fa-tooth mr-1"></i> Xizmat:</span>
                    <span class="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[140px]">${apt.serviceName}</span>
                  </div>
                </div>
                ${apt.notes ? `<div class="text-xs text-slate-500 italic mb-3">"${apt.notes}"</div>` : ''}
              </div>
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div class="font-bold text-sky-600 text-sm">
                  ${formatMoney(apt.price || 0)}
                </div>
                <div class="flex items-center gap-1.5">
                  <button onclick="app.copyAppointmentSMS('${apt.id}')" title="SMS/Telegram xabar nusxasi" class="p-2 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 text-xs">
                    <i class="fa-regular fa-copy"></i> SMS
                  </button>
                  <button onclick="app.quickChangeAptStatus('${apt.id}')" title="Holatni almashtirish" class="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs">
                    <i class="fa-solid fa-arrows-rotate"></i>
                  </button>
                  <button onclick="app.deleteAppointment('${apt.id}')" title="O'chirish" class="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  openAddAppointmentModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('appointment-form-modal');
    if (!modal) return;

    const patSelect = document.getElementById('apt-form-patient');
    if (patSelect) {
      patSelect.innerHTML = `<option value="">-- Bemorni tanlang --</option>` +
        this.data.patients.map(p => `<option value="${p.id}">${p.name} (${p.phone})</option>`).join('');
    }

    const docSelect = document.getElementById('apt-form-doctor');
    if (docSelect) {
      docSelect.innerHTML = `<option value="">-- Shifokorni tanlang --</option>` +
        this.data.doctors.map(d => `<option value="${d.id}">${d.name} (${d.specialty})</option>`).join('');
    }

    const srvSelect = document.getElementById('apt-form-service');
    if (srvSelect) {
      srvSelect.innerHTML = `<option value="">-- Xizmatni tanlang --</option>` +
        this.data.services.map(s => `<option value="${s.id}" data-price="${s.price}">${s.name} - ${formatMoney(s.price)}</option>`).join('');
      
      srvSelect.onchange = (e) => {
        const opt = e.target.selectedOptions[0];
        if (opt && opt.getAttribute('data-price')) {
          document.getElementById('apt-form-price').value = opt.getAttribute('data-price');
        }
      };
    }

    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('apt-form-date').value = today;
    document.getElementById('apt-form-time').value = "11:00";

    modal.classList.remove('hidden');
  }

  closeAppointmentModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('appointment-form-modal');
    if (modal) modal.classList.add('hidden');
  }

  saveAppointmentForm(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    const patientId = document.getElementById('apt-form-patient').value;
    const doctorId = document.getElementById('apt-form-doctor').value;
    const serviceId = document.getElementById('apt-form-service').value;
    const date = document.getElementById('apt-form-date').value;
    const time = document.getElementById('apt-form-time').value;
    const price = parseFloat(document.getElementById('apt-form-price').value) || 0;
    const notes = document.getElementById('apt-form-notes').value.trim();

    if (!patientId || !doctorId || !serviceId || !date || !time) {
      this.showToast("Barcha majburiy maydonlarni to'ldiring!", "warning");
      return;
    }

    const patient = this.data.patients.find(p => p.id === patientId);
    const doctor = this.data.doctors.find(d => d.id === doctorId);
    const service = this.data.services.find(s => s.id === serviceId);

    const newApt = {
      id: `APT-${1000 + this.data.appointments.length + 1}`,
      patientId,
      patientName: patient?.name || "Bemor",
      patientPhone: patient?.phone || "",
      doctorId,
      doctorName: doctor?.name || "Shifokor",
      serviceId,
      serviceName: service?.name || "Xizmat",
      date,
      time,
      status: 'pending',
      notes,
      price
    };

    this.data.appointments.unshift(newApt);
    DentalStorage.save(this.data);
    this.showToast("Yangi qabul muvaffaqiyatli rejalashtirildi!", "success");
    if (window.confetti) window.confetti({ particleCount: 40, spread: 50 });

    this.closeAppointmentModal();
    this.renderAppointmentsList();
    this.renderDashboard();
  }

  deleteAppointment(id) {
    DentalAudio.playClick();
    if (confirm("Qabulni o'chirib tashlamoqchimisiz?")) {
      this.data.appointments = this.data.appointments.filter(a => a.id !== id);
      DentalStorage.save(this.data);
      this.showToast("Qabul o'chirildi", "info");
      this.renderAppointmentsList();
      this.renderDashboard();
    }
  }

  copyAppointmentSMS(id) {
    DentalAudio.playClick();
    const apt = this.data.appointments.find(a => a.id === id);
    if (!apt) return;

    const text = `Assalomu alaykum, ${apt.patientName}! Siz ${formatDate(apt.date)} soat ${apt.time} da DentSmart klinikasida ${apt.doctorName} qabuliga yozildingiz. Xizmat: ${apt.serviceName}. Manzil: ${this.data.clinic.address}. Ma'lumot uchun: ${this.data.clinic.phone}`;
    navigator.clipboard.writeText(text).then(() => {
      this.showToast("SMS xabar matni nusxalandi!", "success");
    }).catch(() => {
      alert(text);
    });
  }

  // ==========================================
  // 4. ODONTOGRAMMA
  // ==========================================
  renderOdontogramView() {
    const patientSelect = document.getElementById('odonto-patient-select');
    if (patientSelect) {
      patientSelect.innerHTML = `<option value="">-- Bemorni tanlang --</option>` +
        this.data.patients.map(p => `<option value="${p.id}" ${p.id === this.selectedOdontogramPatientId ? 'selected' : ''}>${p.name} (${p.phone})</option>`).join('');

      patientSelect.onchange = (e) => {
        this.selectedOdontogramPatientId = e.target.value;
        this.renderOdontogramView();
      };
    }

    if (!this.selectedOdontogramPatientId && this.data.patients.length > 0) {
      this.selectedOdontogramPatientId = this.data.patients[0].id;
      if (patientSelect) patientSelect.value = this.selectedOdontogramPatientId;
    }

    const patient = this.data.patients.find(p => p.id === this.selectedOdontogramPatientId);
    if (!patient) return;

    const patHeader = document.getElementById('odonto-selected-patient-info');
    if (patHeader) {
      patHeader.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="w-10 h-10 rounded-full bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300 flex items-center justify-center font-bold text-sm">
            ${patient.name.slice(0, 1)}
          </span>
          <div>
            <h4 class="font-bold text-slate-800 dark:text-white text-base">${patient.name}</h4>
            <div class="text-xs text-slate-400">Tel: ${patient.phone} | Balans: ${formatMoney(patient.balance || 0)}</div>
          </div>
        </div>
      `;
    }

    if (!this.odontogramRenderer) {
      this.odontogramRenderer = new ToothChartRenderer('standalone-odontogram-container', {
        patientTeeth: patient.teeth || generateEmptyTeeth(),
        onToothClick: (num) => {
          this.openToothDiagnosisModal(this.selectedOdontogramPatientId, num);
        }
      });
    } else {
      this.odontogramRenderer.setTeethData(patient.teeth);
    }
  }

  // ==========================================
  // 5. XIZMATLAR
  // ==========================================
  renderServicesList(filterCategory = null) {
    const container = document.getElementById('services-grid');
    if (!container) return;

    let list = this.data.services;
    if (filterCategory && filterCategory !== 'all') {
      list = list.filter(s => s.category === filterCategory);
    }

    container.innerHTML = list.map(s => `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:border-sky-300 transition-all">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
              ${s.category}
            </span>
            <span class="text-xs text-slate-400 font-mono">${s.duration} daqiqa</span>
          </div>
          <h4 class="font-bold text-slate-800 dark:text-white text-base mb-1">${s.name}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">${s.desc || ''}</p>
        </div>
        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div class="font-extrabold text-base text-slate-900 dark:text-white">
            ${formatMoney(s.price)}
          </div>
          <div class="flex items-center gap-1">
            <button onclick="app.openEditServiceModal('${s.id}')" title="Tahrirlash" class="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200">
              <i class="fa-solid fa-pen text-xs"></i>
            </button>
            <button onclick="app.deleteService('${s.id}')" title="O'chirish" class="p-1.5 rounded-lg bg-rose-50 dark:bg-slate-800 text-rose-600 hover:bg-rose-100">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  openAddServiceModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('service-form-modal');
    const form = document.getElementById('service-form');
    if (!modal || !form) return;

    form.reset();
    document.getElementById('service-form-id').value = '';
    document.getElementById('service-modal-title').innerText = "Yangi Xizmat Qo'shish";
    modal.classList.remove('hidden');
  }

  openEditServiceModal(id) {
    DentalAudio.playClick();
    const srv = this.data.services.find(s => s.id === id);
    if (!srv) return;

    const modal = document.getElementById('service-form-modal');
    if (!modal) return;

    document.getElementById('service-modal-title').innerText = "Xizmatni Tahrirlash";
    document.getElementById('service-form-id').value = srv.id;
    document.getElementById('srv-form-name').value = srv.name;
    document.getElementById('srv-form-category').value = srv.category;
    document.getElementById('srv-form-price').value = srv.price;
    document.getElementById('srv-form-duration').value = srv.duration;
    document.getElementById('srv-form-desc').value = srv.desc || '';

    modal.classList.remove('hidden');
  }

  closeServiceModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('service-form-modal');
    if (modal) modal.classList.add('hidden');
  }

  saveServiceForm(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    const id = document.getElementById('service-form-id').value;
    const name = document.getElementById('srv-form-name').value.trim();
    const category = document.getElementById('srv-form-category').value;
    const price = parseFloat(document.getElementById('srv-form-price').value) || 0;
    const duration = parseInt(document.getElementById('srv-form-duration').value) || 30;
    const desc = document.getElementById('srv-form-desc').value.trim();

    if (!name || price <= 0) {
      this.showToast("Xizmat nomi va narxini to'g'ri kiriting!", "warning");
      return;
    }

    if (id) {
      const srv = this.data.services.find(s => s.id === id);
      if (srv) {
        srv.name = name;
        srv.category = category;
        srv.price = price;
        srv.duration = duration;
        srv.desc = desc;
        this.showToast("Xizmat ma'lumotlari yangilandi!", "success");
      }
    } else {
      const newSrv = {
        id: `SRV-${this.data.services.length + 1 < 10 ? '0' : ''}${this.data.services.length + 1}`,
        name,
        category,
        price,
        duration,
        desc
      };
      this.data.services.push(newSrv);
      this.showToast("Yangi xizmat qo'shildi!", "success");
    }

    DentalStorage.save(this.data);
    this.closeServiceModal();
    this.renderServicesList();
  }

  deleteService(id) {
    DentalAudio.playClick();
    if (confirm("Bu xizmatni o'chirib tashlamoqchimisiz?")) {
      this.data.services = this.data.services.filter(s => s.id !== id);
      DentalStorage.save(this.data);
      this.showToast("Xizmat o'chirildi", "info");
      this.renderServicesList();
    }
  }

  // ==========================================
  // 6. KASSA VA MOLIYA
  // ==========================================
  renderBillingView() {
    const container = document.getElementById('billing-table-body');
    const totalRevenueBadge = document.getElementById('billing-total-amount');

    const total = this.data.transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    if (totalRevenueBadge) totalRevenueBadge.innerText = formatMoney(total);

    if (!container) return;

    if (this.data.transactions.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 text-center text-slate-400">Hozircha to'lovlar mavjud emas</td>
        </tr>
      `;
      return;
    }

    container.innerHTML = this.data.transactions.map(t => `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
        <td class="py-3 px-4 font-mono text-xs text-sky-600 font-bold">${t.receiptNumber}</td>
        <td class="py-3 px-4 text-xs text-slate-500">${t.date}</td>
        <td class="py-3 px-4 font-bold text-slate-800 dark:text-white">${t.patientName}</td>
        <td class="py-3 px-4 text-sm text-slate-600 dark:text-slate-300">${t.serviceName}</td>
        <td class="py-3 px-4 text-xs text-slate-500">
          <span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${t.paymentMethod}</span>
        </td>
        <td class="py-3 px-4 font-bold text-emerald-600">${formatMoney(t.amount)}</td>
        <td class="py-3 px-4 text-right">
          <button onclick="app.printReceipt('${t.id}')" title="Kvitansiyani chop etish" class="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 text-xs font-semibold">
            <i class="fa-solid fa-print mr-1"></i> Chek
          </button>
        </td>
      </tr>
    `).join('');
  }

  openAddPaymentModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('payment-form-modal');
    if (!modal) return;

    const patSelect = document.getElementById('pay-form-patient');
    if (patSelect) {
      patSelect.innerHTML = `<option value="">-- Bemorni tanlang --</option>` +
        this.data.patients.map(p => `<option value="${p.id}">${p.name} (Qarz: ${formatMoney(p.balance || 0)})</option>`).join('');
    }

    const docSelect = document.getElementById('pay-form-doctor');
    if (docSelect) {
      docSelect.innerHTML = `<option value="">-- Shifokor --</option>` +
        this.data.doctors.map(d => `<option value="${d.name}">${d.name}</option>`).join('');
    }

    modal.classList.remove('hidden');
  }

  closePaymentModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('payment-form-modal');
    if (modal) modal.classList.add('hidden');
  }

  savePaymentForm(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    const patientId = document.getElementById('pay-form-patient').value;
    const serviceName = document.getElementById('pay-form-service').value.trim();
    const doctorName = document.getElementById('pay-form-doctor').value;
    const amount = parseFloat(document.getElementById('pay-form-amount').value) || 0;
    const paymentMethod = document.getElementById('pay-form-method').value;

    if (!patientId || !serviceName || amount <= 0) {
      this.showToast("Barcha maydonlarni to'ldiring!", "warning");
      return;
    }

    const patient = this.data.patients.find(p => p.id === patientId);
    const receiptNumber = `CHK-${Math.floor(10000 + Math.random() * 90000)}`;

    const newTx = {
      id: `TRX-${Date.now()}`,
      patientId,
      patientName: patient?.name || "Bemor",
      serviceName,
      amount,
      paymentMethod,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      doctorName: doctorName || "DentSmart Shifokori",
      receiptNumber
    };

    this.data.transactions.unshift(newTx);
    if (patient) {
      patient.totalPaid = (patient.totalPaid || 0) + amount;
      if (patient.balance >= amount) patient.balance -= amount;
      else patient.balance = 0;
    }

    DentalStorage.save(this.data);
    this.showToast("To'lov qabul qilindi!", "success");
    this.closePaymentModal();
    this.renderBillingView();
    this.renderDashboard();
    this.printReceipt(newTx.id);
  }

  printReceipt(txId) {
    DentalAudio.playClick();
    const tx = this.data.transactions.find(t => t.id === txId);
    if (!tx) return;

    const modal = document.getElementById('receipt-print-modal');
    if (!modal) return;

    document.getElementById('chk-clinic-name').innerText = this.data.clinic.name;
    document.getElementById('chk-clinic-address').innerText = this.data.clinic.address;
    document.getElementById('chk-clinic-phone').innerText = this.data.clinic.phone;
    document.getElementById('chk-receipt-num').innerText = tx.receiptNumber;
    document.getElementById('chk-date').innerText = tx.date;
    document.getElementById('chk-patient-name').innerText = tx.patientName;
    document.getElementById('chk-doctor-name').innerText = tx.doctorName;
    document.getElementById('chk-service-name').innerText = tx.serviceName;
    document.getElementById('chk-amount').innerText = formatMoney(tx.amount);
    document.getElementById('chk-payment-method').innerText = tx.paymentMethod;

    modal.classList.remove('hidden');
  }

  closeReceiptModal() {
    DentalAudio.playClick();
    const modal = document.getElementById('receipt-print-modal');
    if (modal) modal.classList.add('hidden');
  }

  executePrint() {
    DentalAudio.playClick();
    window.print();
  }

  // ==========================================
  // 7. SHIFOKORLAR
  // ==========================================
  renderDoctorsList() {
    const container = document.getElementById('doctors-grid');
    if (!container) return;

    container.innerHTML = this.data.doctors.map(d => `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:border-sky-400 transition-all">
        <div>
          <div class="flex items-center gap-4 mb-4">
            <span class="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center text-3xl shadow-sm">
              ${d.avatar || '👨‍⚕️'}
            </span>
            <div>
              <h4 class="font-bold text-slate-800 dark:text-white text-base">${d.name}</h4>
              <div class="text-xs text-sky-600 dark:text-sky-400 font-medium">${d.specialty}</div>
              <div class="text-xs text-slate-400 mt-0.5">Tajriba: <b>${d.experience}</b> | ${d.room}</div>
            </div>
          </div>
          <div class="space-y-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl mb-4">
            <div class="flex items-center justify-between">
              <span><i class="fa-regular fa-calendar-check text-sky-500 mr-1.5"></i> Ish kunlari:</span>
              <span class="font-semibold text-slate-700 dark:text-slate-200">${d.workingDays}</span>
            </div>
            <div class="flex items-center justify-between">
              <span><i class="fa-solid fa-phone text-sky-500 mr-1.5"></i> Aloqa:</span>
              <a href="tel:${d.phone}" class="font-semibold text-sky-600">${d.phone}</a>
            </div>
            <div class="flex items-center justify-between">
              <span><i class="fa-solid fa-star text-amber-500 mr-1.5"></i> Reyting:</span>
              <span class="font-bold text-amber-600">${d.rating} / 5.0</span>
            </div>
          </div>
        </div>
        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span class="text-xs text-slate-400">Qabul qilingan: <b>${d.patientsCount}</b> bemor</span>
          <button onclick="app.quickBookWithDoctor('${d.id}')" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold transition-colors">
            Qabulga yozish
          </button>
        </div>
      </div>
    `).join('');
  }

  quickBookWithDoctor(doctorId) {
    DentalAudio.playClick();
    this.openAddAppointmentModal();
    const docSelect = document.getElementById('apt-form-doctor');
    if (docSelect) docSelect.value = doctorId;
  }

  // ==========================================
  // 8. ONLINE QABUL
  // ==========================================
  renderBookingPortal() {
    const srvContainer = document.getElementById('online-srv-options');
    const docContainer = document.getElementById('online-doc-options');

    if (srvContainer) {
      srvContainer.innerHTML = this.data.services.map((s, idx) => `
        <label class="flex items-center p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500 cursor-pointer bg-white dark:bg-slate-900 transition-colors">
          <input type="radio" name="online_service" value="${s.id}" data-name="${s.name}" data-price="${s.price}" class="w-4 h-4 text-sky-600 focus:ring-sky-500" ${idx === 0 ? 'checked' : ''}>
          <div class="ml-3 flex-1">
            <div class="text-sm font-bold text-slate-800 dark:text-white">${s.name}</div>
            <div class="text-xs text-slate-400">${s.category} • ${s.duration} daqiqa</div>
          </div>
          <div class="font-bold text-sky-600 text-sm">${formatMoney(s.price)}</div>
        </label>
      `).join('');
    }

    if (docContainer) {
      docContainer.innerHTML = this.data.doctors.map((d, idx) => `
        <label class="flex items-center p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500 cursor-pointer bg-white dark:bg-slate-900 transition-colors">
          <input type="radio" name="online_doctor" value="${d.id}" data-name="${d.name}" class="w-4 h-4 text-sky-600 focus:ring-sky-500" ${idx === 0 ? 'checked' : ''}>
          <div class="ml-3 flex-1 flex items-center gap-3">
            <span class="text-2xl">${d.avatar || '👨‍⚕️'}</span>
            <div>
              <div class="text-sm font-bold text-slate-800 dark:text-white">${d.name}</div>
              <div class="text-xs text-slate-400">${d.specialty} • ${d.room}</div>
            </div>
          </div>
        </label>
      `).join('');
    }

    const dateInput = document.getElementById('online-booking-date');
    if (dateInput) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      dateInput.value = tomorrow.toISOString().slice(0, 10);
    }
  }

  submitOnlineBooking(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    const name = document.getElementById('online-pat-name').value.trim();
    const phone = document.getElementById('online-pat-phone').value.trim();
    const date = document.getElementById('online-booking-date').value;
    const time = document.getElementById('online-booking-time').value;
    const notes = document.getElementById('online-booking-notes').value.trim();

    const selectedServiceRadio = document.querySelector('input[name="online_service"]:checked');
    const selectedDoctorRadio = document.querySelector('input[name="online_doctor"]:checked');

    if (!name || !phone || !date || !time || !selectedServiceRadio || !selectedDoctorRadio) {
      this.showToast("Iltimos, barcha maydonlarni to'ldiring!", "warning");
      return;
    }

    const serviceId = selectedServiceRadio.value;
    const serviceName = selectedServiceRadio.getAttribute('data-name');
    const price = parseFloat(selectedServiceRadio.getAttribute('data-price')) || 0;
    const doctorId = selectedDoctorRadio.value;
    const doctorName = selectedDoctorRadio.getAttribute('data-name');

    let patient = this.data.patients.find(p => p.phone === phone);
    if (!patient) {
      patient = {
        id: `PAT-00${this.data.patients.length + 1}`,
        name,
        phone,
        birthDate: '',
        gender: 'erkak',
        address: '',
        allergies: "Yo'q",
        bloodGroup: '',
        notes: "Online qabul orqali ro'yxatdan o'tdi",
        createdAt: new Date().toISOString().slice(0, 10),
        totalPaid: 0,
        balance: 0,
        teeth: generateEmptyTeeth()
      };
      this.data.patients.push(patient);
    }

    const newApt = {
      id: `APT-${1000 + this.data.appointments.length + 1}`,
      patientId: patient.id,
      patientName: name,
      patientPhone: phone,
      doctorId,
      doctorName,
      serviceId,
      serviceName,
      date,
      time,
      status: 'pending',
      notes: notes ? `Online buyurtma: ${notes}` : 'Online buyurtma',
      price
    };

    this.data.appointments.unshift(newApt);
    DentalStorage.save(this.data);

    const passModal = document.getElementById('booking-success-modal');
    if (passModal) {
      document.getElementById('pass-apt-id').innerText = newApt.id;
      document.getElementById('pass-name').innerText = name;
      document.getElementById('pass-phone').innerText = phone;
      document.getElementById('pass-doctor').innerText = doctorName;
      document.getElementById('pass-service').innerText = serviceName;
      document.getElementById('pass-datetime').innerText = `${formatDate(date)} soat ${time}`;
      document.getElementById('pass-price').innerText = formatMoney(price);
      passModal.classList.remove('hidden');
    }

    if (window.confetti) {
      window.confetti({ particleCount: 70, spread: 80 });
    }
  }

  closeBookingPassModal() {
    DentalAudio.playClick();
    const passModal = document.getElementById('booking-success-modal');
    if (passModal) passModal.classList.add('hidden');
    this.switchTab('dashboard');
  }

  // ==========================================
  // 9. SOZLAMALAR
  // ==========================================
  renderSettingsView() {
    const c = this.data.clinic;
    document.getElementById('set-clinic-name').value = c.name || '';
    document.getElementById('set-clinic-slogan').value = c.slogan || '';
    document.getElementById('set-clinic-phone').value = c.phone || '';
    document.getElementById('set-clinic-mobile').value = c.mobile || '';
    document.getElementById('set-clinic-address').value = c.address || '';
    document.getElementById('set-clinic-landmark').value = c.landmark || '';
    document.getElementById('set-clinic-hours').value = c.workingHours || '';
  }

  saveClinicSettings(e) {
    e.preventDefault();
    DentalAudio.playSuccess();
    this.data.clinic = {
      name: document.getElementById('set-clinic-name').value.trim(),
      slogan: document.getElementById('set-clinic-slogan').value.trim(),
      phone: document.getElementById('set-clinic-phone').value.trim(),
      mobile: document.getElementById('set-clinic-mobile').value.trim(),
      address: document.getElementById('set-clinic-address').value.trim(),
      landmark: document.getElementById('set-clinic-landmark').value.trim(),
      workingHours: document.getElementById('set-clinic-hours').value.trim()
    };
    DentalStorage.save(this.data);
    this.showToast("Klinika ma'lumotlari saqlandi!", "success");
    document.querySelectorAll('.app-clinic-title').forEach(el => el.innerText = this.data.clinic.name);
  }

  exportBackup() {
    DentalAudio.playClick();
    DentalStorage.exportJSON();
    this.showToast("Baza zaxira nusxasi yuklab olindi", "success");
  }

  triggerImportBackup() {
    DentalAudio.playClick();
    const fileInput = document.getElementById('import-file-input');
    if (fileInput) fileInput.click();
  }

  handleImportFile(file) {
    if (!file) return;
    DentalStorage.importJSON(file, (success, msg) => {
      if (success) {
        this.data = DentalStorage.load();
        this.showToast(msg, "success");
        setTimeout(() => location.reload(), 1000);
      } else {
        this.showToast(msg, "error");
      }
    });
  }

  resetDemoData() {
    DentalAudio.playClick();
    if (confirm("Haqiqatan ham barcha ma'lumotlarni dastlabki namunaviy holatga qaytarmoqchimisiz?")) {
      this.data = DentalStorage.reset();
      this.showToast("Namunaviy ma'lumotlar qayta yuklandi!", "info");
      setTimeout(() => location.reload(), 800);
    }
  }

  handleGlobalSearch(query) {
    if (!query || query.trim() === '') return;
    const q = query.toLowerCase().trim();
    const matchedPatient = this.data.patients.find(p => p.name.toLowerCase().includes(q) || p.phone.includes(q));
    if (matchedPatient && this.activeTab !== 'patients') {
      this.switchTab('patients');
      this.filterPatients(q);
    }
  }
}

// Ilovani ishga tushirish
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new DentSmartApp();
  window.app = app;
});
