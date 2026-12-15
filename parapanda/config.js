// Parapanda config, fed by the same environment variables as Adez
export const GIFTED_API   = process.env.GIFTED_TECH_API || process.env.GIFTED_API || 'https://api.gifted.co.ke';
export const MP3_API_URL  = process.env.MP3_API_URL || 'https://mcow.gifted.co.ke';
export const GIFTED_KEY   = process.env.GIFTED_API_KEY || process.env.GIFTED_APIKEY || 'gifted';
export const OWNER_NUMBER = (process.env.OWNER_NUMBER || '254111783552').replace(/\D/g, '');
export const GEMINI_KEYS  = (process.env.API_KEYS || '').split(',').map((s) => s.trim()).filter(Boolean);
export const PUTER_AI_URL = process.env.PUTER_AI_URL || '';
export const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
export const GITHUB_USER  = process.env.GITHUB_USER || '';
export const GITHUB_EMAIL = process.env.GITHUB_EMAIL || '';
export default { giftedApi: GIFTED_API, mp3ApiUrl: MP3_API_URL, giftedKey: GIFTED_KEY, ownerNumber: OWNER_NUMBER, geminiKeys: GEMINI_KEYS, puterAiUrl: PUTER_AI_URL, githubToken: GITHUB_TOKEN, githubUser: GITHUB_USER, githubEmail: GITHUB_EMAIL };
