import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const EDGE_PATH =
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function renderInline(text) {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  let inCode = false
  let codeLang = ''
  let codeBuf = []
  let inList = false
  let listType = 'ul'
  let inTable = false
  let tableHeaderDone = false

  const closeList = () => {
    if (inList) {
      out.push(`</${listType}>`)
      inList = false
    }
  }

  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table>')
      inTable = false
      tableHeaderDone = false
    }
  }

  for (const line of lines) {
    if (line.startsWith('```')) {
      closeList()
      if (!inCode) {
        inCode = true
        codeLang = line.slice(3).trim()
        codeBuf = []
      } else {
        const isAscii =
          codeLang === 'text' && codeBuf.some((l) => l.includes('+---'))
        const cls = isAscii ? ' class="ascii-box"' : ''
        out.push(
          `<pre${cls}><code class="lang-${escapeHtml(codeLang || 'text')}">${escapeHtml(codeBuf.join('\n'))}</code></pre>`,
        )
        inCode = false
      }
      continue
    }

    if (inCode) {
      codeBuf.push(line)
      continue
    }

    if (line.trim() === '') {
      closeList()
      closeTable()
      continue
    }

    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      closeList()
      const cells = line
        .trim()
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())
      const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c))
      if (isSeparator) {
        tableHeaderDone = true
        continue
      }
      if (!inTable) {
        inTable = true
        tableHeaderDone = false
        out.push('<table><thead><tr>')
        for (const c of cells) {
          out.push(`<th>${renderInline(escapeHtml(c))}</th>`)
        }
        out.push('</tr></thead><tbody>')
      } else if (!tableHeaderDone) {
        for (const c of cells) {
          out.push(`<td>${renderInline(escapeHtml(c))}</td>`)
        }
      } else {
        out.push('<tr>')
        for (const c of cells) {
          out.push(`<td>${renderInline(escapeHtml(c))}</td>`)
        }
        out.push('</tr>')
      }
      continue
    }

    closeTable()

    if (line.trim() === '---') {
      closeList()
      out.push('<hr />')
      continue
    }

    const headingMatch = /^(#{1,4})\s+(.*)$/.exec(line)
    if (headingMatch) {
      closeList()
      const level = headingMatch[1].length
      out.push(`<h${level}>${renderInline(escapeHtml(headingMatch[2]))}</h${level}>`)
      continue
    }

    if (line.startsWith('> ')) {
      closeList()
      out.push(`<blockquote>${renderInline(escapeHtml(line.slice(2)))}</blockquote>`)
      continue
    }

    const ulMatch = /^[-*]\s+(.*)$/.exec(line)
    if (ulMatch) {
      if (!inList || listType !== 'ul') {
        closeList()
        inList = true
        listType = 'ul'
        out.push('<ul>')
      }
      out.push(`<li>${renderInline(escapeHtml(ulMatch[1]))}</li>`)
      continue
    }

    const olMatch = /^\d+\.\s+(.*)$/.exec(line)
    if (olMatch) {
      if (!inList || listType !== 'ol') {
        closeList()
        inList = true
        listType = 'ol'
        out.push('<ol>')
      }
      out.push(`<li>${renderInline(escapeHtml(olMatch[1]))}</li>`)
      continue
    }

    closeList()
    out.push(`<p>${renderInline(escapeHtml(line))}</p>`)
  }

  closeList()
  closeTable()
  return out.join('\n')
}

function buildBookPdf({ title, subtitle, files, outputPdf }) {
  const chaptersHtml = files
    .map((relPath, idx) => {
      const fullPath = path.join(__dirname, relPath)
      const md = fs.readFileSync(fullPath, 'utf-8')
      const cls = idx === 0 ? 'chapter' : 'chapter page-break'
      return `<section class="${cls}">${markdownToHtml(md)}</section>`
    })
    .join('\n')

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body {
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    color: #1e293b;
    line-height: 1.55;
    font-size: 10.5pt;
  }
  .cover {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 230mm;
    border-left: 6px solid #0f172a;
    padding-left: 24px;
  }
  .cover .badge {
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #0284c7;
    margin-bottom: 12px;
  }
  .cover h1 { font-size: 26pt; color: #0f172a; margin: 0 0 12px 0; line-height: 1.2; border: none; }
  .cover p { font-size: 12pt; color: #475569; margin: 0 0 24px 0; }
  .cover .meta { font-size: 9.5pt; color: #64748b; }
  .page-break { page-break-before: always; }
  h1 { font-size: 18pt; color: #0f172a; border-bottom: 2px solid #0284c7; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 13.5pt; color: #0f172a; margin-top: 18px; }
  h3 { font-size: 11.5pt; color: #1e3a8a; margin-top: 14px; }
  p { margin: 8px 0; }
  ul, ol { margin: 8px 0 8px 20px; padding: 0; }
  li { margin: 4px 0; }
  code {
    font-family: "Cascadia Code", Consolas, monospace;
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 9pt;
  }
  pre {
    background: #0f172a;
    color: #e2e8f0;
    padding: 12px;
    border-radius: 6px;
    overflow-x: hidden;
    white-space: pre-wrap;
    word-break: break-word;
    font-size: 8.5pt;
    line-height: 1.4;
    page-break-inside: avoid;
  }
  pre code { background: transparent; padding: 0; color: inherit; font-size: inherit; }
  pre.ascii-box {
    background: #f8fafc;
    color: #0f172a;
    border: 1.5px solid #94a3b8;
    font-size: 7.8pt;
    line-height: 1.3;
  }
  blockquote {
    margin: 10px 0;
    padding: 10px 14px;
    background: #f0f9ff;
    border-left: 4px solid #0284c7;
    border-radius: 0 6px 6px 0;
    page-break-inside: avoid;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 9pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #f1f5f9;
    font-weight: 700;
    color: #0f172a;
  }
  hr { border: none; border-top: 1px solid #cbd5e1; margin: 16px 0; }
</style>
</head>
<body>
  <div class="cover">
    <div class="badge">BookForge + SenseiBackendGrandLine</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(subtitle)}</p>
    <div class="meta">Stack: Node.js ESM · TypeScript 7.0.2 · Fastify 5.12.8 · Drizzle ORM 0.45.4 · SQLite · Zod 4.6.7 · Vitest 5.1.2 · Biome 2.6.9</div>
  </div>
  ${chaptersHtml}
</body>
</html>`

  const tmpHtml = path.join(__dirname, `${path.basename(outputPdf, '.pdf')}.tmp.html`)
  const outPdfPath = path.join(__dirname, outputPdf)
  fs.writeFileSync(tmpHtml, html, 'utf-8')

  const fileUrl = `file:///${tmpHtml.replace(/\\/g, '/')}`
  execFileSync(EDGE_PATH, [
    '--headless',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${outPdfPath}`,
    fileUrl,
  ])

  fs.unlinkSync(tmpHtml)
  const sizeKb = Math.round(fs.statSync(outPdfPath).size / 1024)
  console.log(`✅ Gerado: ${outputPdf} (${sizeKb} KB)`)
}

buildBookPdf({
  title: 'Livro 1 — Workflow Profissional de Engenharia Backend',
  subtitle:
    'Workspace Reutilizável, Spec-Driven Development (SDD), AGENTS.md, Prompt Engineering e Arquitetura Universal do Zero',
  files: [
    '01-o-estaleiro-universal.md',
    '02-sdd-agents-e-prompt-engineering.md',
    '02b-prompt-engineering-avancado-e-evals.md',
    '03-guia-universal-qualquer-backend.md',
  ],
  outputPdf: 'livro-01-workflow-profissional.pdf',
})

buildBookPdf({
  title: 'Livro 2 — Guia Prático: Backend Local-First do App Atleta Pro',
  subtitle:
    'Construindo na raça o motor de Corrida, Caminhada, Calistenia e Futebol Pro com Fastify, Drizzle ORM, SQLite, Kalman, Homografia 2D e Douglas-Peucker',
  files: [
    'guia-atleta-pro/01-arquitetura-local-first-e-fila.md',
    'guia-atleta-pro/02-drizzle-sqlite-e-perfil-atleta.md',
    'guia-atleta-pro/03-corrida-caminhada-calistenia-solid.md',
    'guia-atleta-pro/04-modo-futebol-pro-na-api.md',
    'guia-atleta-pro/05-buster-call-erros-e-filtro-kalman.md',
    'guia-atleta-pro/06-metricas-futebol-e-homografia-2d.md',
    'guia-atleta-pro/07-douglas-peucker-ia-fake-export-e-dashboard.md',
  ],
  outputPdf: 'livro-02-guia-atleta-pro-backend.pdf',
})
