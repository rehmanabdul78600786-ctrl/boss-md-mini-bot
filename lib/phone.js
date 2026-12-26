// Number ko WhatsApp wali shakal mein lana: country code ke sath, sirf hindse.
// 03076411099, 3076411099, 00923076411099 aur +92 307 6411099 -> 923076411099
const { parsePhoneNumberFromString } = require('libphonenumber-js');

function toWhatsApp(input, home = 'PK') {
    const digits = String(input || '').replace(/\D/g, '').replace(/^00/, '');
    if (digits.length < 8 || digits.length > 15) return null;
    const world = digits[0] === '0' ? null : parsePhoneNumberFromString(`+${digits}`);
    if (world?.isValid()) return world.number.slice(1);
    // Country code nahi likha: apne mulk ka number samjho.
    const looksLocal = digits[0] === '0' || digits.length === 10;
    const local = looksLocal ? parsePhoneNumberFromString(digits, home) : null;
    if (local?.isValid()) return local.number.slice(1);
    return world?.isPossible() ? world.number.slice(1) : null;
}

module.exports = { toWhatsApp };
