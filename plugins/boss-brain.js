// AI ke tayyar kaam: aik command, aik kaam. Dimagh lib/brain.js mein hai.
const { add, oops } = require('../lib/bossKit');
const { think } = require('../lib/brain');

const SAME = 'Answer in the same language as the text. Give only the result, no introduction.';
for (const [name, alias, icon, desc, usage, ask] of [
    ['summarize', ['summary', 'khulasa'], '📌', 'Short summary of a long text', 'paste a long text, or reply to one', `Summarize the text in 3 to 5 short points. ${SAME}`],
    ['grammar', ['fixtext', 'correct'], '✍️', 'Fix grammar and spelling', 'she dont like apple', `Correct the grammar and spelling. Keep the meaning and tone. ${SAME}`],
    ['explain', ['samjhao'], '💡', 'Explain anything in easy words', 'how does WiFi work', 'Explain in very easy words with one everyday example, under 150 words, in the language of the question.'],
    ['writeemail', ['email', 'mail'], '📧', 'Write a polite email', 'ask my boss for one day off', 'Write a short, polite, ready-to-send email with a subject line for this purpose. Use [brackets] for anything you do not know.'],
    ['essay', ['mazmoon'], '📚', 'Write a short essay', 'importance of time', 'Write a clear essay of about 250 words on this topic in the language of the request.'],
    ['poem', ['nazm'], '🌙', 'Write a new poem', 'about friendship', 'Write a new, original poem of 8 to 12 lines about this. Do not copy any existing poem.'],
    ['aistory', ['kahani'], '📖', 'Write a short story', 'a cat who runs a tea shop', 'Write an original, family-friendly short story of about 200 words with a surprise at the end.'],
    ['roman', ['romanurdu'], '🔤', 'Translate to Roman Urdu', 'Where are you going?', 'Translate the text to natural Roman Urdu (Urdu in English letters). Give only the translation.'],
    ['english', ['toenglish'], '🇬🇧', 'Translate to English', 'tum kahan ja rahe ho', 'Translate the text to natural English. Give only the translation.'],
    ['captions', ['instacaption'], '📸', 'Five captions for a post', 'sunset with friends', 'Write 5 short, fresh social media captions for this, numbered, each on its own line.'],
    ['hashtags', ['tagsgen'], '#️⃣', 'Hashtags for a post', 'cooking channel biryani video', 'Give 15 relevant hashtags in one paragraph. Nothing else.'],
    ['ideas', ['idea'], '🧠', 'Ten fresh ideas', 'youtube channel about bikes', 'Give 10 short, practical, fresh ideas for this, numbered.'],
    ['replyto', ['jawab'], '💬', 'Suggest replies to a message', 'reply to a message with this', 'Suggest 3 different replies to this message: friendly, formal and funny. Label each. Use the language of the message.']
]) add(name, alias, 'ai', desc, icon, usage, async ({ q, mark, box, send }) => {
    await mark('⏳');
    const a = await think(`${ask}\n\nText:\n${q.slice(0, 6000)}`);
    if (!a) throw oops('🤖 All AI servers are busy right now. Please try again in a few minutes.');
    await send({ text: `${icon} *${name.toUpperCase()}*\n\n${a.slice(0, 6000)}` });
    await mark('✅');
});
