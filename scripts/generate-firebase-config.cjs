const fs = require('fs');
const path = require('path');

const envPath = path.resolve(process.cwd(), '.env');
const outPath = path.resolve(process.cwd(), 'src', 'firebase-config.js');

if (!fs.existsSync(envPath)) {
  console.error('.env file not found in project root — cannot generate firebase-config.js');
  process.exit(0);
}

const content = fs.readFileSync(envPath, 'utf8');
const lines = content.split(/\r?\n/);
const obj = {};
for (const l of lines) {
  if (!l || !l.includes('=')) continue;
  const idx = l.indexOf('=');
  const key = l.slice(0, idx).trim();
  const val = l.slice(idx + 1).trim();
  if (key.startsWith('VITE_FIREBASE_')) {
    const short = key.replace('VITE_FIREBASE_', '');
    obj[short] = val;
  }
}

const config = {
  apiKey: obj.API_KEY || '',
  authDomain: obj.AUTH_DOMAIN || '',
  projectId: obj.PROJECT_ID || '',
  storageBucket: obj.STORAGE_BUCKET || '',
  messagingSenderId: obj.MESSAGING_SENDER_ID || '',
  appId: obj.APP_ID || ''
};

const out = `export default ${JSON.stringify(config, null, 2)};\n`;
fs.writeFileSync(outPath, out, 'utf8');
console.log('Wrote', outPath);
