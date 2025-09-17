export function onlyDigits(value) {
  return (value || '').replace(/\D/g, '');
}

export function formatCPF(value) {
  const v = onlyDigits(value).slice(0, 11);
  return v
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function formatCNPJ(value) {
  const v = onlyDigits(value).slice(0, 14);
  return v
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export function validateCPF(value) {
  const v = onlyDigits(value);
  if (v.length !== 11 || /^([0-9])\1+$/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(v.charAt(i), 10) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(v.charAt(9), 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(v.charAt(i), 10) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  return rev === parseInt(v.charAt(10), 10);
}

export function validateCNPJ(value) {
  const v = onlyDigits(value);
  if (v.length !== 14) return false;
  if (/^([0-9])\1+$/.test(v)) return false;
  let t = v.length - 2, d = v.substring(t), d1 = parseInt(d.charAt(0), 10), d2 = parseInt(d.charAt(1), 10);
  const calc = (x) => {
    let n = 0, y = x - 7;
    for (let i = x; i >= 1; i--) {
      n += parseInt(v.charAt(x - i), 10) * y--;
      if (y < 2) y = 9;
    }
    return 11 - (n % 11);
  };
  let dg = calc(t);
  if (dg > 9) dg = 0;
  if (dg !== d1) return false;
  dg = calc(t + 1);
  if (dg > 9) dg = 0;
  return dg === d2;
}

export function attachMask(input, type) {
  input.addEventListener('input', () => {
    input.value = type === 'CPF' ? formatCPF(input.value) : formatCNPJ(input.value);
  });
}

export async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  const bytes = Array.from(new Uint8Array(buf));
  return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}




