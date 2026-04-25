# Phyllotaxis Plant Spiral Creativity Action

A TypeScript GitHub Action and CLI that turns creative pattern request files into organic phyllotaxis artifacts. It uses Vogel's sunflower formula, the golden angle, Fibonacci parastichy counts, and domain mappings for knitting, music, journaling, photography, and color studies.

## What it generates

For each request, the action writes any requested combination of:

- `*.svg` visual point field with highlighted opposing parastichy spirals
- `*.json` full machine-readable pattern data
- `*.md` human instructions for the selected creative domain
- `PHYLLOTAXIS-REPORT.md` summary report

## GitHub Action usage

```yaml
name: Generate phyllotaxis patterns
on: [workflow_dispatch]

jobs:
  phyllotaxis:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ./
        with:
          input-dir: examples
          output-dir: out
          report-file: PHYLLOTAXIS-REPORT.md
          formats: svg,json,md
      - uses: actions/upload-artifact@v4
        with:
          name: phyllotaxis-artifacts
          path: |
            out
            PHYLLOTAXIS-REPORT.md
```

The action is composite. It runs `npm install`, `npm run build`, and then executes the TypeScript CLI with the inputs mapped to flags.

## Inputs

| Input | Default | Description |
|---|---:|---|
| `input-dir` | `examples` | Directory containing `.json`, `.yaml`, `.yml`, or `.csv` request files. |
| `output-dir` | `out` | Directory for generated artifacts. |
| `report-file` | `PHYLLOTAXIS-REPORT.md` | Markdown report path. |
| `formats` | `svg,json,md` | Comma-separated artifact formats. |

## Local development

```bash
npm install
npm run build
npm test
node dist/cli.js --input examples --output out --report PHYLLOTAXIS-REPORT.md
```

## Request format

JSON can be a single object, an array, or an object with a `requests` array.

```json
{
  "requests": [
    {
      "name": "sunflower-knit-55",
      "domain": "knit",
      "plantType": "sunflower",
      "count": 55,
      "palette": ["#1b4332", "#2d6a4f", "#52b788", "#ffd166"],
      "constraints": { "yarnWeight": "DK" }
    }
  ]
}
```

CSV files should include headers such as `name,domain,plantType,count,width,height`.

## Algorithm

The core point field follows Vogel's formula:

- `theta = n × goldenAngle`
- `r = c × sqrt(n)`
- `goldenAngle = 360 × (1 - 1 / goldenRatio) ≈ 137.507764°`

Plant types alter divergence and radial curvature:

- `sunflower`: dense, canonical Fibonacci seed packing
- `pinecone`: steeper cone-like spiral
- `succulent`: compact rosette-like spacing
- other values: generic golden-angle phyllotaxis

Parastichy analysis scans Fibonacci neighbor steps and scores point-chain spacing as a lightweight Hough-like proxy for visible spiral families. The expected parastichy pair is the nearby Fibonacci pair for the requested scale.

## Creative domains

- `knit`: creates a Fibonacci stitch chart with filled and open stitch symbols.
- `music`: creates a pulse rhythm where attacks follow golden-angle divisions.
- `journal`: creates expanding page zones for prompts and reflections.
- `photo`: creates focal points for an organic collage layout.
- `color`: creates a color walk through the spiral.

## Project layout

```text
action.yml          Composite GitHub Action definition
src/index.ts        Library: algorithms, domain adaptation, renderers
src/cli.ts          Command-line interface used by the action
tests/              Vitest suite
examples/           Sample request files
```

## License

MIT
