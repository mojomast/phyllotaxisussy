export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
export const GOLDEN_ANGLE_DEGREES = 360 * (1 - 1 / GOLDEN_RATIO);
export const GOLDEN_ANGLE_RADIANS = (GOLDEN_ANGLE_DEGREES * Math.PI) / 180;

export type CreativeDomain = 'knit' | 'music' | 'journal' | 'photo' | 'color' | string;
export type PlantType = 'sunflower' | 'pinecone' | 'succulent' | 'generic' | string;
export type OutputFormat = 'svg' | 'json' | 'md';

export interface PatternRequest {
  name?: string;
  domain?: CreativeDomain;
  plantType?: PlantType;
  count?: number;
  scale?: number;
  constraints?: Record<string, unknown>;
  palette?: string[];
  width?: number;
  height?: number;
}

export interface PhyllotaxisPoint {
  index: number;
  radius: number;
  theta: number;
  thetaDegrees: number;
  x: number;
  y: number;
  normalizedX: number;
  normalizedY: number;
  ring: number;
  color: string;
}

export interface ParastichyAnalysis {
  expected: [number, number];
  candidates: number[];
  dominantTurns: number[];
  score: number;
  method: string;
}

export interface DomainArtifact {
  domain: CreativeDomain;
  title: string;
  instructions: string[];
  grid?: string[];
  rhythm?: number[];
  zones?: Array<{ label: string; x: number; y: number; radius: number }>;
}

export interface GeneratedPattern {
  request: Required<Omit<PatternRequest, 'constraints' | 'palette'>> & {
    constraints: Record<string, unknown>;
    palette: string[];
  };
  goldenAngleDegrees: number;
  points: PhyllotaxisPoint[];
  parastichy: ParastichyAnalysis;
  artifact: DomainArtifact;
}

const DEFAULT_PALETTE = ['#2f9e44', '#74b816', '#f08c00', '#e67700', '#5c940d', '#ffd43b'];

export function fibonacciUpTo(max: number): number[] {
  const values = [1, 2];
  while (values[values.length - 1] < max) values.push(values[values.length - 1] + values[values.length - 2]);
  return values;
}

export function nearestFibonacciPair(n: number): [number, number] {
  const fib = fibonacciUpTo(Math.max(3, n));
  let best: [number, number] = [1, 2];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < fib.length - 1; i += 1) {
    const midpoint = (fib[i] + fib[i + 1]) / 2;
    const distance = Math.abs(n / GOLDEN_RATIO - midpoint);
    if (distance < bestDistance) {
      best = [fib[i], fib[i + 1]];
      bestDistance = distance;
    }
  }
  return best;
}

export function plantParameters(plantType: PlantType): { divergence: number; radialScale: number; curvature: number; label: string } {
  const key = String(plantType || 'generic').toLowerCase();
  if (key === 'pinecone') return { divergence: GOLDEN_ANGLE_RADIANS * 0.965, radialScale: 7.4, curvature: 1.12, label: 'steep pinecone cone spiral' };
  if (key === 'succulent') return { divergence: GOLDEN_ANGLE_RADIANS * 1.035, radialScale: 6.1, curvature: 0.92, label: 'compact succulent rosette' };
  if (key === 'sunflower') return { divergence: GOLDEN_ANGLE_RADIANS, radialScale: 6.8, curvature: 1, label: 'dense sunflower seed head' };
  return { divergence: GOLDEN_ANGLE_RADIANS, radialScale: 6.5, curvature: 1, label: 'generic phyllotaxis spiral' };
}

export function normalizeRequest(input: PatternRequest): GeneratedPattern['request'] {
  const count = Math.max(1, Math.floor(Number(input.count ?? input.scale ?? 55)));
  return {
    name: sanitizeName(input.name || `${input.plantType || 'sunflower'}-${input.domain || 'pattern'}-${count}`),
    domain: input.domain || 'journal',
    plantType: input.plantType || 'sunflower',
    count,
    scale: Number(input.scale ?? count),
    width: Math.max(200, Math.floor(Number(input.width ?? 900))),
    height: Math.max(200, Math.floor(Number(input.height ?? 900))),
    constraints: input.constraints || {},
    palette: input.palette && input.palette.length > 0 ? input.palette : DEFAULT_PALETTE,
  };
}

export function sanitizeName(name: string): string {
  return String(name).trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'phyllotaxis-pattern';
}

export function generateVogelSpiral(request: PatternRequest): GeneratedPattern {
  const req = normalizeRequest(request);
  const params = plantParameters(req.plantType);
  const cx = req.width / 2;
  const cy = req.height / 2;
  const maxRawRadius = params.radialScale * Math.sqrt(Math.max(1, req.count - 1)) ** params.curvature;
  const fit = Math.min(req.width, req.height) * 0.45 / Math.max(1, maxRawRadius);
  const points: PhyllotaxisPoint[] = [];

  for (let i = 0; i < req.count; i += 1) {
    const theta = i * params.divergence;
    const rawRadius = params.radialScale * Math.sqrt(i) ** params.curvature;
    const radius = rawRadius * fit;
    const x = cx + radius * Math.cos(theta);
    const y = cy + radius * Math.sin(theta);
    points.push({
      index: i,
      radius,
      theta,
      thetaDegrees: ((theta * 180) / Math.PI) % 360,
      x,
      y,
      normalizedX: (x - cx) / (Math.min(req.width, req.height) / 2),
      normalizedY: (y - cy) / (Math.min(req.width, req.height) / 2),
      ring: Math.floor(Math.sqrt(i)),
      color: req.palette[i % req.palette.length],
    });
  }

  return {
    request: req,
    goldenAngleDegrees: GOLDEN_ANGLE_DEGREES,
    points,
    parastichy: detectParastichy(points),
    artifact: adaptToDomain(req.domain, points, req),
  };
}

export function detectParastichy(points: PhyllotaxisPoint[]): ParastichyAnalysis {
  const expected = nearestFibonacciPair(points.length);
  const maxCandidate = Math.min(34, Math.max(3, Math.floor(points.length / 2)));
  const candidates = fibonacciUpTo(maxCandidate).filter((n) => n >= 3 && n <= maxCandidate);
  const scored = candidates.map((step) => {
    const distances: number[] = [];
    for (let i = 0; i + step < points.length; i += 1) {
      const a = points[i];
      const b = points[i + step];
      distances.push(Math.hypot(a.x - b.x, a.y - b.y));
    }
    const avg = distances.reduce((sum, d) => sum + d, 0) / Math.max(1, distances.length);
    const variance = distances.reduce((sum, d) => sum + (d - avg) ** 2, 0) / Math.max(1, distances.length);
    return { step, score: 1 / (1 + avg + Math.sqrt(variance)) };
  });
  const dominantTurns = scored.sort((a, b) => b.score - a.score).slice(0, 2).map((s) => s.step).sort((a, b) => a - b);
  return {
    expected,
    candidates,
    dominantTurns: dominantTurns.length >= 2 ? dominantTurns : [...expected],
    score: Number((scored[0]?.score ?? 0).toFixed(6)),
    method: 'neighbor-step distance scan over Fibonacci candidates (Hough-like parastichy proxy)',
  };
}

export function adaptToDomain(domain: CreativeDomain, points: PhyllotaxisPoint[], req: GeneratedPattern['request']): DomainArtifact {
  const key = String(domain).toLowerCase();
  const pair = nearestFibonacciPair(points.length);
  if (key === 'knit') {
    const width = pair[1];
    const rows = Math.ceil(points.length / width);
    const grid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: width }, (_, c) => ((r * width + c) < points.length && points[r * width + c].ring % 2 === 0 ? '●' : '○')).join(' '),
    );
    return { domain, title: `${req.count}-stitch Fibonacci knitting chart`, grid, instructions: [`Cast on ${width} stitches; repeat for ${rows} rows.`, `Accent rows using parastichy counts ${pair[0]} and ${pair[1]}.`, 'Use filled stitches where the spiral ring is even.'] };
  }
  if (key === 'music') {
    const pulses = Math.max(8, pair[0] + pair[1]);
    const rhythm = Array.from({ length: pulses }, (_, beat) => points.some((p) => Math.round((p.thetaDegrees / 360) * pulses) % pulses === beat) ? 1 : 0);
    return { domain, title: `${pulses}-pulse golden-angle rhythm`, rhythm, instructions: [`Play 1 as an attack and 0 as a rest over ${pulses} pulses.`, `Emphasize every ${pair[0]} and ${pair[1]} pulses for opposing spiral feel.`] };
  }
  if (key === 'photo') {
    const zones = points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 12)) === 0).slice(0, 12).map((p, i) => ({ label: `photo-${i + 1}`, x: round(p.x), y: round(p.y), radius: round(18 + p.ring * 2) }));
    return { domain, title: 'Golden-angle photo collage focal map', zones, instructions: ['Place largest image near the center.', 'Use outer spiral points for supporting details.', `Crop around ${pair[0]}:${pair[1]} proportions when possible.`] };
  }
  if (key === 'color') {
    return { domain, title: 'Phyllotaxis color palette walk', instructions: points.slice(0, Math.min(12, points.length)).map((p) => `Step ${p.index + 1}: use ${p.color} at ${Math.round(p.thetaDegrees)}° and radius ${Math.round(p.radius)}.`) };
  }
  const zones = points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 9)) === 0).slice(0, 9).map((p, i) => ({ label: `zone-${i + 1}`, x: round(p.x), y: round(p.y), radius: round(24 + p.ring * 3) }));
  return { domain, title: 'Organic journal page zones', zones, instructions: ['Use the center zone for the main prompt.', 'Let each outer zone expand one idea seeded by the previous zone.', `Review themes in ${pair[0]} and ${pair[1]} item clusters.`] };
}

export function renderSvg(pattern: GeneratedPattern): string {
  const { width, height, name, plantType, domain } = pattern.request;
  const pair = pattern.parastichy.expected;
  const circles = pattern.points.map((p) => `<circle cx="${round(p.x)}" cy="${round(p.y)}" r="${Math.max(3, 8 - p.ring * 0.15).toFixed(2)}" fill="${p.color}" opacity="0.86"><title>${p.index}: ${Math.round(p.thetaDegrees)}°</title></circle>`).join('\n  ');
  const lines = renderParastichyLines(pattern.points, pair[0], '#2b8a3e') + '\n' + renderParastichyLines(pattern.points, pair[1], '#f08c00');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${name} phyllotaxis pattern">
  <rect width="100%" height="100%" fill="#fffdf5"/>
  <text x="24" y="36" font-family="system-ui, sans-serif" font-size="22" fill="#1b4332">${escapeXml(name)} — ${escapeXml(String(plantType))} ${escapeXml(String(domain))}</text>
  <text x="24" y="62" font-family="system-ui, sans-serif" font-size="14" fill="#495057">Golden angle ${pattern.goldenAngleDegrees.toFixed(3)}° · parastichy ${pair[0]}/${pair[1]}</text>
  <g fill="none" stroke-width="1.1" opacity="0.28">${lines}</g>
  <g>${circles}</g>
</svg>
`;
}

function renderParastichyLines(points: PhyllotaxisPoint[], step: number, stroke: string): string {
  const segments: string[] = [];
  for (let start = 0; start < step; start += 1) {
    const chain = [];
    for (let i = start; i < points.length; i += step) chain.push(`${round(points[i].x)},${round(points[i].y)}`);
    if (chain.length > 1) segments.push(`<polyline points="${chain.join(' ')}" stroke="${stroke}"/>`);
  }
  return segments.join('\n');
}

export function renderMarkdown(pattern: GeneratedPattern): string {
  const req = pattern.request;
  const pair = pattern.parastichy.expected;
  const sections = [`# ${req.name}`,'',`- Domain: ${req.domain}`,`- Plant type: ${req.plantType}`,`- Elements: ${req.count}`,`- Golden angle: ${pattern.goldenAngleDegrees.toFixed(6)}°`,`- Expected parastichy: ${pair[0]} / ${pair[1]}`,`- Detected turns: ${pattern.parastichy.dominantTurns.join(' / ')}`,`- Detection method: ${pattern.parastichy.method}`,'',`## ${pattern.artifact.title}`,'',...pattern.artifact.instructions.map((line) => `- ${line}`)];
  if (pattern.artifact.grid) sections.push('', '## Stitch Grid', '', '```', ...pattern.artifact.grid, '```');
  if (pattern.artifact.rhythm) sections.push('', '## Rhythm', '', pattern.artifact.rhythm.join(' '));
  if (pattern.artifact.zones) sections.push('', '## Zones', '', ...pattern.artifact.zones.map((z) => `- ${z.label}: (${z.x}, ${z.y}), radius ${z.radius}`));
  return `${sections.join('\n')}\n`;
}

export function renderJson(pattern: GeneratedPattern): string {
  return `${JSON.stringify(pattern, null, 2)}\n`;
}

export function renderReport(patterns: GeneratedPattern[]): string {
  const lines = ['# PHYLLOTAXIS REPORT', '', `Generated ${patterns.length} pattern${patterns.length === 1 ? '' : 's'}.`, ''];
  for (const pattern of patterns) {
    lines.push(`## ${pattern.request.name}`, '', `- Domain: ${pattern.request.domain}`, `- Plant: ${pattern.request.plantType}`, `- Count: ${pattern.request.count}`, `- Golden angle: ${pattern.goldenAngleDegrees.toFixed(3)}°`, `- Parastichy: ${pattern.parastichy.expected[0]} / ${pattern.parastichy.expected[1]}`, `- Artifact: ${pattern.artifact.title}`, '');
  }
  return `${lines.join('\n')}\n`;
}

function round(value: number): number { return Number(value.toFixed(2)); }
function escapeXml(value: string): string { return value.replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[ch] || ch)); }
