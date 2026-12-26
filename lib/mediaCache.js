// Apni pics aur menu ka gaana WhatsApp par aik dafa upload hota hai, phir aik ghanta wahi istemal hota hai.
// Bahar ke links cache nahi hote: aik hi link se har dafa nayi pic aa sakti hai.
const HOUR = 60 * 60 * 1000;
const items = new Map();
const mine = key => /[\\/]assets[\\/]|boss-menu-/.test(key);

module.exports = {
    get(key) {
        const x = items.get(key);
        if (x && Date.now() - x.at < HOUR) return x.value;
        items.delete(key);
        return undefined;
    },
    set(key, value) { if (mine(key)) items.set(key, { at: Date.now(), value }); return true; },
    del(key) { return items.delete(key); },
    flushAll() { items.clear(); }
};
