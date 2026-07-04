// scripts/write-version.js
import { writeFileSync } from 'fs';

writeFileSync('public/version.json', JSON.stringify({ version: Date.now().toString() }));
console.log('✅ Wrote public/version.json');