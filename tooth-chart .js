/**
 * DentSmart Interactive Odontogram (32 FDI Teeth Chart)
 */

class ToothChartRenderer {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = Object.assign({
      readOnly: false,
      onToothClick: null,
      patientTeeth: null
    }, options);
    this.selectedTooth = null;
  }

  setTeethData(patientTeeth) {
    this.options.patientTeeth = patientTeeth || generateEmptyTeeth();
    this.render();
  }

  // Tish SVG rasmini shakllantirish
  getToothSVG(toothNumber, isUpper, status) {
    const isMolar = [18, 17, 16, 26, 27, 28, 48, 47, 46, 36, 37, 38].includes(toothNumber);
    const isPremolar = [15, 14, 24, 25, 45, 44, 34, 35].includes(toothNumber);
    const isCanine = [13, 23, 43, 33].includes(toothNumber);

    const statusObj = TOOTH_STATUSES[status] || TOOTH_STATUSES.healthy;
    const strokeColor = statusObj.color;
    
    let fillColor = "#ffffff";
    let overlaySymbol = "";
    if (status === 'caries') fillColor = "#fee2e2";
    if (status === 'filled') fillColor = "#e0f2fe";
    if (status === 'pulpitis') fillColor = "#ffedd5";
    if (status === 'crown') fillColor = "#fef08a";
    if (status === 'implant') fillColor = "#ede9fe";
    if (status === 'extracted') {
      fillColor = "#f1f5f9";
      overlaySymbol = `<line x1="8" y1="8" x2="36" y2="46" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
                       <line x1="36" y1="8" x2="8" y2="46" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>`;
    }
    if (status === 'implant') {
      overlaySymbol = `<path d="M16 32 L28 32 M18 36 L26 36 M20 40 L24 40" stroke="#7c3aed" stroke-width="2" stroke-linecap="round"/>`;
    }

    let crownPath = "";
    if (isUpper) {
      if (isMolar) {
        crownPath = "M9,22 C9,14 14,10 22,10 C30,10 35,14 35,22 C35,29 32,32 22,32 C12,32 9,29 9,22 Z";
      } else if (isPremolar) {
        crownPath = "M12,20 C12,13 16,11 22,11 C28,11 32,13 32,20 C32,28 29,31 22,31 C15,31 12,28 12,20 Z";
      } else if (isCanine) {
        crownPath = "M14,21 C14,15 18,9 22,9 C26,9 30,15 30,21 C30,28 27,31 22,31 C17,31 14,28 14,21 Z";
      } else {
        crownPath = "M13,20 C13,14 16,12 22,12 C28,12 31,14 31,20 C31,29 28,31 22,31 C16,31 13,29 13,20 Z";
      }
    } else {
      if (isMolar) {
        crownPath = "M9,20 C9,13 12,10 22,10 C32,10 35,13 35,20 C35,28 30,32 22,32 C14,32 9,28 9,20 Z";
      } else if (isPremolar) {
        crownPath = "M12,21 C12,14 15,11 22,11 C29,11 32,14 32,21 C32,29 28,31 22,31 C16,31 12,29 12,21 Z";
      } else if (isCanine) {
        crownPath = "M14,21 C14,14 17,11 22,11 C27,11 30,14 30,21 C30,29 26,33 22,33 C18,33 14,29 14,21 Z";
      } else {
        crownPath = "M15,22 C15,15 17,11 22,11 C27,11 29,15 29,22 C29,30 27,31 22,31 C17,31 15,30 15,22 Z";
      }
    }

    return `
      <svg viewBox="0 0 44 48" class="w-10 h-11 md:w-11 md:h-12 drop-shadow-sm transition-transform duration-200">
        ${isUpper 
          ? `<path d="M15,12 C15,5 17,2 22,2 C27,2 29,5 29,12" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-dasharray="2,1" opacity="0.7"/>`
          : `<path d="M15,30 C15,40 17,44 22,44 C27,44 29,40 29,30" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-dasharray="2,1" opacity="0.7"/>`
        }
        <path d="${crownPath}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2.2" stroke-linejoin="round" />
        <circle cx="22" cy="21" r="3.5" fill="none" stroke="${strokeColor}" stroke-width="1.2" opacity="0.6"/>
        ${overlaySymbol}
      </svg>
    `;
  }

  renderToothCell(num, isUpper) {
    const teethData = this.options.patientTeeth || {};
    const tooth = teethData[num] || { status: 'healthy', diagnosis: '', treatment: '', price: 0 };
    const statusObj = TOOTH_STATUSES[tooth.status] || TOOTH_STATUSES.healthy;

    return `
      <div class="tooth-item flex flex-col items-center p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 hover:border-sky-400 dark:hover:border-sky-500 transition-all group"
           data-tooth-number="${num}" title="${num} - ${TOOTH_NAMES[num]} (${statusObj.label})">
        <span class="text-[11px] md:text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:text-sky-600 transition-colors">
          ${num}
        </span>
        <div class="my-0.5">
          ${this.getToothSVG(num, isUpper, tooth.status)}
        </div>
        <div class="flex items-center gap-1 mt-0.5">
          <span class="w-2 h-2 rounded-full ring-2 ring-white dark:ring-slate-900" style="background-color: ${statusObj.color}"></span>
          <span class="text-[9px] text-slate-400 font-medium hidden md:inline truncate max-w-[45px]">
            ${statusObj.label}
          </span>
        </div>
      </div>
    `;
  }

  render() {
    if (!this.container) return;

    const upperRight = [18, 17, 16, 15, 14, 13, 12, 11];
    const upperLeft = [21, 22, 23, 24, 25, 26, 27, 28];
    const lowerRight = [48, 47, 46, 45, 44, 43, 42, 41];
    const lowerLeft = [31, 32, 33, 34, 35, 36, 37, 38];

    const teethData = this.options.patientTeeth || {};

    let counts = { healthy: 0, caries: 0, filled: 0, pulpitis: 0, crown: 0, implant: 0, extracted: 0 };
    DEFAULT_TEETH_KEYS.forEach(k => {
      const st = teethData[k]?.status || 'healthy';
      if (counts[st] !== undefined) counts[st]++;
      else counts.healthy++;
    });

    this.container.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-6 shadow-sm border border-slate-200 dark:border-slate-800">
        <div class="flex flex-col md:flex-row md:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="p-2 rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-900/50 dark:text-sky-300">
                <i class="fa-solid fa-tooth text-lg"></i>
              </span>
              <div>
                <h3 class="font-bold text-slate-800 dark:text-white text-base md:text-lg">Interaktiv Tish Formulari (Odontogramma)</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">FDI xalqaro 32 ta tish tizimi. Har bir tishni bosib tashxis va narx belgilang.</p>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Sog'lom: <b>${counts.healthy}</b>
            </span>
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
              <span class="w-2 h-2 rounded-full bg-rose-500"></span> Karies: <b>${counts.caries}</b>
            </span>
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
              <span class="w-2 h-2 rounded-full bg-sky-500"></span> Plomba: <b>${counts.filled}</b>
            </span>
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yellow-50 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800">
              <span class="w-2 h-2 rounded-full bg-yellow-500"></span> Koronka: <b>${counts.crown}</b>
            </span>
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
              <span class="w-2 h-2 rounded-full bg-purple-500"></span> Implant: <b>${counts.implant}</b>
            </span>
          </div>
        </div>

        <div class="overflow-x-auto pb-2">
          <div class="min-w-[700px] flex flex-col gap-6">
            <div class="relative bg-gradient-to-b from-sky-50/50 to-transparent dark:from-slate-800/40 dark:to-transparent p-3 rounded-2xl border border-sky-100/60 dark:border-slate-800">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                <span>O'ng tomon (1-kvadrant: 18 - 11)</span>
                <span class="px-2.5 py-0.5 bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300 rounded-full font-bold uppercase tracking-wider text-[10px]">
                  Yuqori Jag' (Maxilla)
                </span>
                <span>Chap tomon (2-kvadrant: 21 - 28)</span>
              </div>
              <div class="grid grid-cols-16 gap-1 md:gap-1.5 justify-center items-center">
                <div class="col-span-8 grid grid-cols-8 gap-1 md:gap-1.5">
                  ${upperRight.map(num => this.renderToothCell(num, true)).join('')}
                </div>
                <div class="col-span-8 grid grid-cols-8 gap-1 md:gap-1.5">
                  ${upperLeft.map(num => this.renderToothCell(num, true)).join('')}
                </div>
              </div>
            </div>

            <div class="flex items-center justify-center my-[-8px]">
              <div class="h-0.5 bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-700 to-transparent w-full"></div>
            </div>

            <div class="relative bg-gradient-to-t from-sky-50/50 to-transparent dark:from-slate-800/40 dark:to-transparent p-3 rounded-2xl border border-sky-100/60 dark:border-slate-800">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                <span>O'ng tomon (4-kvadrant: 48 - 41)</span>
                <span class="px-2.5 py-0.5 bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300 rounded-full font-bold uppercase tracking-wider text-[10px]">
                  Pastki Jag' (Mandibula)
                </span>
                <span>Chap tomon (3-kvadrant: 31 - 38)</span>
              </div>
              <div class="grid grid-cols-16 gap-1 md:gap-1.5 justify-center items-center">
                <div class="col-span-8 grid grid-cols-8 gap-1 md:gap-1.5">
                  ${lowerRight.map(num => this.renderToothCell(num, false)).join('')}
                </div>
                <div class="col-span-8 grid grid-cols-8 gap-1 md:gap-1.5">
                  ${lowerLeft.map(num => this.renderToothCell(num, false)).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
          <div class="flex flex-wrap items-center gap-3">
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-white border-2 border-emerald-500"></span> Sog'lom</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-rose-100 border-2 border-rose-500"></span> Karies</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-sky-100 border-2 border-sky-500"></span> Plomba</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-amber-100 border-2 border-amber-500"></span> Pulpit</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-yellow-100 border-2 border-yellow-500"></span> Koronka</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-purple-100 border-2 border-purple-500"></span> Implant</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-slate-200 border-2 border-slate-400 relative flex items-center justify-center text-[10px] text-red-500 font-bold">✕</span> Olingan</span>
          </div>
          <div class="text-[11px] text-sky-600 dark:text-sky-400 font-medium">
            💡 Tish ustiga bosing — batafsil ko'rik va muolaja qo'shish oynasi ochiladi.
          </div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('.tooth-item').forEach(el => {
      el.addEventListener('click', (e) => {
        DentalAudio.playClick();
        const toothNum = parseInt(el.getAttribute('data-tooth-number'));
        if (typeof this.options.onToothClick === 'function') {
          this.options.onToothClick(toothNum);
        }
      });
    });
  }
}
