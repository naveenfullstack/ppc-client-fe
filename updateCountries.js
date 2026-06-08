const https = require('https');
const fs = require('fs');
const path = require('path');
const url = 'https://restcountries.com/v3.1/all?fields=cca2,currencies';
https.get(url, (res) => {
  if (res.statusCode !== 200) {
    console.error('bad status', res.statusCode);
    process.exit(1);
  }
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    const countries = JSON.parse(data);
    const currencyMap = {};
    countries.forEach((c) => {
      if (c.cca2 && c.currencies) {
        const codes = Object.keys(c.currencies);
        const currency = c.currencies[codes[0]];
        if (currency && currency.symbol) {
          currencyMap[c.cca2] = currency.symbol;
        }
      }
    });
    const filePath = path.join(process.cwd(), 'shared', 'json', 'countries.json');
    const fileData = fs.readFileSync(filePath, 'utf8');
    const local = JSON.parse(fileData);
    const missing = [];
    const updated = local.map((entry) => {
      const symbol = currencyMap[entry.code];
      if (!symbol) missing.push(entry.code);
      return { ...entry, currencySymble: symbol || '¤' };
    });
    console.log('missing count', missing.length, missing.slice(0,20));
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 4) + '\n', 'utf8');
    console.log('Updated file');
  });
}).on('error', (e) => { console.error('fetch error', e); process.exit(1); });
