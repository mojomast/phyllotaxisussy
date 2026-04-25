import { describe, expect, it } from 'vitest';
import { adaptToDomain, detectParastichy, fibonacciUpTo, generateVogelSpiral, GOLDEN_ANGLE_DEGREES, nearestFibonacciPair, normalizeRequest, plantParameters, renderJson, renderMarkdown, renderReport, renderSvg, sanitizeName } from '../src/index.js';

describe('phyllotaxis core', () => {
  it('uses the mathematical golden angle', () => {
    expect(GOLDEN_ANGLE_DEGREES).toBeGreaterThan(137);
    expect(GOLDEN_ANGLE_DEGREES).toBeLessThan(138);
  });

  it('builds Fibonacci values up to a maximum', () => {
    expect(fibonacciUpTo(21)).toEqual([1, 2, 3, 5, 8, 13, 21]);
  });

  it('selects a nearby Fibonacci parastichy pair', () => {
    expect(nearestFibonacciPair(55)).toEqual([21, 34]);
  });

  it('sanitizes artifact names', () => {
    expect(sanitizeName('Sunflower Knit #1!')).toBe('sunflower-knit-1');
  });

  it('normalizes defaults', () => {
    const req = normalizeRequest({});
    expect(req.count).toBe(55);
    expect(req.width).toBe(900);
    expect(req.palette.length).toBeGreaterThan(0);
  });

  it('provides distinct plant parameters', () => {
    expect(plantParameters('pinecone').divergence).not.toBe(plantParameters('sunflower').divergence);
    expect(plantParameters('succulent').label).toContain('succulent');
  });

  it('generates the requested number of Vogel spiral points', () => {
    const pattern = generateVogelSpiral({ name: 'test', count: 34, plantType: 'sunflower' });
    expect(pattern.points).toHaveLength(34);
    expect(pattern.points[0].x).toBeCloseTo(450);
    expect(pattern.points[0].y).toBeCloseTo(450);
  });

  it('keeps generated points inside the canvas', () => {
    const pattern = generateVogelSpiral({ count: 89, width: 600, height: 600 });
    expect(pattern.points.every((p) => p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 600)).toBe(true);
  });

  it('detects parastichy candidates', () => {
    const pattern = generateVogelSpiral({ count: 55 });
    const analysis = detectParastichy(pattern.points);
    expect(analysis.candidates).toContain(13);
    expect(analysis.expected).toEqual([21, 34]);
    expect(analysis.method).toContain('parastichy');
  });

  it('adapts patterns to knitting grids', () => {
    const pattern = generateVogelSpiral({ count: 21, domain: 'knit' });
    expect(pattern.artifact.grid).toBeDefined();
    expect(pattern.artifact.instructions.join(' ')).toContain('Cast on');
  });

  it('adapts patterns to music rhythms', () => {
    const req = normalizeRequest({ count: 34, domain: 'music' });
    const artifact = adaptToDomain('music', generateVogelSpiral(req).points, req);
    expect(artifact.rhythm).toBeDefined();
    expect(artifact.rhythm!.some((beat) => beat === 1)).toBe(true);
  });

  it('renders SVG artifacts', () => {
    const svg = renderSvg(generateVogelSpiral({ name: 'svg-test', count: 13 }));
    expect(svg).toContain('<svg');
    expect(svg).toContain('<circle');
    expect(svg).toContain('Golden angle');
  });

  it('renders Markdown artifacts', () => {
    const md = renderMarkdown(generateVogelSpiral({ name: 'md-test', count: 13, domain: 'journal' }));
    expect(md).toContain('# md-test');
    expect(md).toContain('Expected parastichy');
  });

  it('renders JSON artifacts', () => {
    const json = JSON.parse(renderJson(generateVogelSpiral({ name: 'json-test', count: 8 })));
    expect(json.request.name).toBe('json-test');
    expect(json.points).toHaveLength(8);
  });

  it('renders a multi-pattern report', () => {
    const report = renderReport([generateVogelSpiral({ name: 'a', count: 8 }), generateVogelSpiral({ name: 'b', count: 13 })]);
    expect(report).toContain('Generated 2 patterns');
    expect(report).toContain('## a');
    expect(report).toContain('## b');
  });
});
