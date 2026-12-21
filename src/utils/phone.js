/** What someone typed or pasted, as up to 10 digits (without +91 / 0 in front). */
export const mobileDigits = (value) => {
    let d = String(value || '').replace(/\D/g, '');
    if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
    else if (d.length > 10 && d.startsWith('0')) d = d.slice(1);
    return d.slice(0, 10);
};

/** A valid Indian mobile number (10 digits, starting 6–9). */
export const isMobile = (value) => /^[6-9]\d{9}$/.test(value || '');
