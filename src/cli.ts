#!/usr/bin/env node
import { Command } from 'commander';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'js-yaml';
import { generateVogelSpiral, PatternRequest, renderJson, renderMarkdown, renderReport, renderSvg, sanitizeName, type OutputFormat } from './index.js';

interface CliOptions {
  input: string;
  output: string;
  report: string;
  formats: string;
}

const program = new Command();
program
  .name('phyllotaxis')
  .description('Generate plant spiral creative pattern artifacts from JSON, YAML, or CSV requests.')
  .option('-i, --input <dir>', 'input directory', 'examples')
  .option('-o, --output <dir>', 'output directory', 'out')
  .option('-r, --report <file>', 'markdown report file', 'PHYLLOTAXIS-REPORT.md')
  .option('-f, --formats <list>', 'comma-separated formats: svg,json,md', 'svg,json,md')
  .parse(process.argv);

main(program.opts<CliOptions>()).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`phyllotaxis: ${message}`);
  process.exit(1);
});

export async function main(options: CliOptions): Promise<void> {
  const inputDir = path.resolve(options.input);
  const outputDir = path.resolve(options.output);
  const reportFile = path.resolve(options.report);
  const formats = parseFormats(options.formats);

  if (!existsSync(inputDir)) throw new Error(`input directory does not exist: ${inputDir}`);
  await mkdir(outputDir, { recursive: true });

  const requests = await loadRequests(inputDir);
  if (requests.length === 0) throw new Error(`no request files found in ${inputDir}`);
  const patterns = requests.map((request) => generateVogelSpiral(request));

  for (const pattern of patterns) {
    const base = sanitizeName(pattern.request.name);
    if (formats.includes('svg')) await writeFile(path.join(outputDir, `${base}.svg`), renderSvg(pattern), 'utf8');
    if (formats.includes('json')) await writeFile(path.join(outputDir, `${base}.json`), renderJson(pattern), 'utf8');
    if (formats.includes('md')) await writeFile(path.join(outputDir, `${base}.md`), renderMarkdown(pattern), 'utf8');
  }
  await writeFile(reportFile, renderReport(patterns), 'utf8');
  console.log(`Generated ${patterns.length} phyllotaxis pattern(s).`);
  console.log(`Artifacts: ${outputDir}`);
  console.log(`Report: ${reportFile}`);
}

function parseFormats(value: string): OutputFormat[] {
  const allowed = new Set<OutputFormat>(['svg', 'json', 'md']);
  const formats = value.split(',').map((part) => part.trim().toLowerCase()).filter(Boolean) as OutputFormat[];
  const invalid = formats.filter((format) => !allowed.has(format));
  if (invalid.length > 0) throw new Error(`unsupported format(s): ${invalid.join(', ')}`);
  return formats.length > 0 ? [...new Set(formats)] : ['svg', 'json', 'md'];
}

async function loadRequests(inputDir: string): Promise<PatternRequest[]> {
  const entries = await readdir(inputDir, { withFileTypes: true });
  const requests: PatternRequest[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const fullPath = path.join(inputDir, entry.name);
    const ext = path.extname(entry.name).toLowerCase();
    if (!['.json', '.yaml', '.yml', '.csv'].includes(ext)) continue;
    const text = await readFile(fullPath, 'utf8');
    const parsed = parseRequestFile(text, ext, entry.name);
    requests.push(...parsed);
  }
  return requests;
}

function parseRequestFile(text: string, ext: string, fileName: string): PatternRequest[] {
  if (ext === '.json') {
    const data = JSON.parse(text) as unknown;
    return normalizeParsed(data, fileName);
  }
  if (ext === '.yaml' || ext === '.yml') {
    const data = yaml.load(text) as unknown;
    return normalizeParsed(data, fileName);
  }
  return parseCsv(text, fileName);
}

function normalizeParsed(data: unknown, fileName: string): PatternRequest[] {
  if (Array.isArray(data)) return data.map((item, index) => coerceRequest(item, `${fileName}-${index + 1}`));
  if (data && typeof data === 'object' && Array.isArray((data as { requests?: unknown[] }).requests)) {
    return (data as { requests: unknown[] }).requests.map((item, index) => coerceRequest(item, `${fileName}-${index + 1}`));
  }
  return [coerceRequest(data, fileName)];
}

function coerceRequest(value: unknown, fallbackName: string): PatternRequest {
  if (!value || typeof value !== 'object') return { name: fallbackName, count: 55 };
  const record = value as Record<string, unknown>;
  return {
    name: typeof record.name === 'string' ? record.name : fallbackName,
    domain: typeof record.domain === 'string' ? record.domain : 'journal',
    plantType: typeof record.plantType === 'string' ? record.plantType : typeof record.plant_type === 'string' ? record.plant_type : 'sunflower',
    count: Number(record.count ?? record.scale ?? 55),
    scale: Number(record.scale ?? record.count ?? 55),
    width: record.width === undefined ? undefined : Number(record.width),
    height: record.height === undefined ? undefined : Number(record.height),
    palette: Array.isArray(record.palette) ? record.palette.map(String) : undefined,
    constraints: record.constraints && typeof record.constraints === 'object' ? record.constraints as Record<string, unknown> : {},
  };
}

function parseCsv(text: string, fileName: string): PatternRequest[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line, index) => {
    const values = splitCsvLine(line);
    const record: Record<string, string> = {};
    headers.forEach((header, i) => { record[header] = values[i] ?? ''; });
    return coerceRequest(record, `${fileName}-${index + 1}`);
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { out.push(current); current = ''; }
    else current += ch;
  }
  out.push(current);
  return out.map((v) => v.trim());
}
