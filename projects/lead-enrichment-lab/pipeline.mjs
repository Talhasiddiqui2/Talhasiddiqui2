import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const normalize = value => String(value ?? '').trim();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeLead(record) {
  if (!record || typeof record !== 'object') return null;
  const name = normalize(record.name);
  try {
    const url = new URL(normalize(record.website));
    if (!name || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    const domain = url.hostname.toLowerCase().replace(/^www\./, '');
    const email = normalize(record.email).toLowerCase();
    return { name, website: url.origin, domain, email: emailPattern.test(email) ? email : '', source: normalize(record.source) || 'sample' };
  } catch {
    return null;
  }
}

export function buildPipeline(records) {
  if (!Array.isArray(records)) throw new TypeError('Expected an array of lead records');
  const leads = new Map();
  let rejected = 0;
  let duplicates = 0;
  for (const record of records) {
    const lead = normalizeLead(record);
    if (!lead) { rejected++; continue; }
    if (leads.has(lead.domain)) {
      duplicates++;
      const previous = leads.get(lead.domain);
      if (!previous.email && lead.email) leads.set(lead.domain, { ...previous, email: lead.email });
      continue;
    }
    leads.set(lead.domain, lead);
  }
  const rows = [...leads.values()].map(lead => ({
    ...lead, queue: lead.email ? 'review' : 'needs-enrichment'
  }));
  return { rows, stats: { received: records.length, rejected, duplicates, unique: rows.length, readyForReview: rows.filter(x => x.queue === 'review').length } };
}

function csvCell(value) {
  let text = String(value ?? '');
  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function toCsv(rows) {
  const keys = ['name', 'website', 'domain', 'email', 'source', 'queue'];
  return [keys.join(','), ...rows.map(row => keys.map(k => csvCell(row[k])).join(','))].join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = process.argv[2] ?? 'sample-leads.json';
  const output = process.argv[3] ?? 'leads.csv';
  try {
    const { rows, stats } = buildPipeline(JSON.parse(await readFile(input, 'utf8')));
    await writeFile(output, toCsv(rows), 'utf8');
    console.log(JSON.stringify({ ...stats, output }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
