// The presentation uses separate files, cookies and ports from the development site.
export const demo = process.argv.includes('--demo');
export const port = demo ? 4001 : Number(process.env.PORT || 4000);
export const host = '127.0.0.1';
