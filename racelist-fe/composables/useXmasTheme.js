// Seasonal Christmas theme.
// - A stored choice ('on' / 'off' in localStorage) always wins.
// - With no stored choice, it is on automatically from 1 December to
//   6 January (Θεοφάνεια).
// The <html> class is applied before first paint by an inline head script
// (see XMAS_BOOT_SCRIPT, registered in app.vue) so there is no flash.

export const XMAS_STORAGE_KEY = 'racelist-xmas-theme';
export const XMAS_CLASS = 'theme-xmas';

// Keep in step with the check in XMAS_BOOT_SCRIPT.
export function isXmasSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

export const XMAS_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem('${XMAS_STORAGE_KEY}');var d=new Date(),m=d.getMonth();var on=s==='on'||(s!=='off'&&(m===11||(m===0&&d.getDate()<=6)));if(on)document.documentElement.classList.add('${XMAS_CLASS}');}catch(e){}})();`;

export function useXmasTheme() {
  const enabled = useState('xmas-theme', () => false);

  function sync() {
    if (import.meta.server) return;
    enabled.value = document.documentElement.classList.contains(XMAS_CLASS);
  }

  function set(on) {
    enabled.value = on;
    if (import.meta.server) return;
    document.documentElement.classList.toggle(XMAS_CLASS, on);
    try {
      localStorage.setItem(XMAS_STORAGE_KEY, on ? 'on' : 'off');
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
  }

  const toggle = () => set(!enabled.value);

  return { enabled, sync, set, toggle, isSeason: isXmasSeason };
}
