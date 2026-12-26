// Session GitHub par save karna, aik number ke liye aik waqt mein aik save.
// Pehle har creds.update alag save karta tha; aik sath chalne par purana data naye ke upar likh jata tha.
function createSessionSaver({ readCreds, save, waitMs = 2000, laterMs = 60000, retryMs = 5000, log = () => {} }) {
    const lastSave = new Map();
    const jobs = new Map(); // number -> { timer, running, dirty }

    function queue(number, ms = Date.now() - (lastSave.get(number) || 0) < laterMs ? laterMs : waitMs) {
        const job = jobs.get(number) || {};
        jobs.set(number, job);
        if (job.running) { job.dirty = true; return; }
        if (job.timer) return;
        job.timer = setTimeout(() => run(number, job), ms);
        if (job.timer.unref) job.timer.unref();
    }
    async function run(number, job) {
        clearTimeout(job.timer);
        job.timer = null; job.dirty = false;
        job.running = (async () => {
            const creds = await readCreds(number).catch(() => null);
            // Jis ne code manga magar pair nahi kiya, us ka session save nahi hota.
            if (!creds || !creds.registered) return true;
            if (jobs.get(number) !== job) return true;
            return !!await save(number, creds);
        })();
        const ok = await job.running.catch(() => false);
        job.running = null;
        if (jobs.get(number) !== job) return;
        if (!ok) { log(`Session save nahi hua, dobara koshish hogi: ${number}`); queue(number, retryMs); }
        else { lastSave.set(number, Date.now()); if (job.dirty) queue(number); else jobs.delete(number); }
    }
    return {
        queue,
        async cancel(number) {
            const job = jobs.get(number);
            jobs.delete(number); lastSave.delete(number);
            if (job) { clearTimeout(job.timer); if (job.running) await job.running.catch(() => {}); }
        },
        flush: () => Promise.all([...jobs].map(([n, job]) => job.running || run(n, job)))
    };
}
module.exports = { createSessionSaver };
