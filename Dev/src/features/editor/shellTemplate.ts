// @module: easyreadstudio.features.editor.shellTemplate
// @purpose: Static accessible workbench HTML shell template for EasyReadStudio.
// @depends-on: none
// @exports: buildWorkbenchShellHtml

export function buildWorkbenchShellHtml(templateOptionsHtml: string): string {
  return `
    <header class="studio-header">
      <div class="wrap">
        <div>
          <p class="eyebrow">CommonsCraft Software · MIT · Zero Telemetry</p>
          <h1>EasyReadStudio</h1>
          <p class="subtitle">Local-first Easy-Read booklet studio with plain-language linting, bilingual layout, offline PWA install, WCAG HTML, and 2-column PDF export.</p>
        </div>
        <div class="header-actions">
          <button type="button" id="btn-export-html" class="btn btn-primary">Export WCAG HTML</button>
          <button type="button" id="btn-export-pdf" class="btn btn-primary">Export 2-Col PDF</button>
          <button type="button" id="btn-export-json" class="btn">Save JSON</button>
          <label class="btn file-btn">
            <span>Load JSON</span>
            <input id="input-import-json" type="file" accept="application/json,.json" hidden />
          </label>
          <label class="btn file-btn">
            <span>Import Symbol Pack</span>
            <input id="input-import-pack" type="file" accept="application/json,.json" hidden />
          </label>
        </div>
      </div>
    </header>

    <main id="editor-main" class="wrap layout">
      <section class="panel meta-panel" aria-label="Booklet details and readability summary">
        <div class="meta-grid">
          <label class="field-label">
            <span>Booklet title</span>
            <input id="doc-title" type="text" />
          </label>
          <label class="field-label">
            <span>Organization / group</span>
            <input id="doc-org" type="text" />
          </label>
          <label class="field-label field-span-2">
            <span>Subtitle</span>
            <input id="doc-subtitle" type="text" />
          </label>
          <label class="field-label field-span-2">
            <span>Load starter template</span>
            <div class="inline-row">
              <select id="select-template">${templateOptionsHtml}</select>
              <button type="button" id="btn-load-template" class="btn">Load</button>
            </div>
          </label>
        </div>

        <div class="pref-row">
          <label class="check-label">
            <input id="opt-legibility" type="checkbox" />
            <span>High-Legibility Spacing (Atkinson / Wide Tracking)</span>
          </label>
          <label class="check-label">
            <input id="opt-margins" type="checkbox" />
            <span>Wide Print Margins (1 in PDF &amp; Print CSS)</span>
          </label>
          <label class="check-label">
            <input id="opt-bilingual" type="checkbox" />
            <span>Bilingual Side-by-Side Layout</span>
          </label>
        </div>

        <div id="bilingual-lang-row" class="bilingual-lang-row" hidden>
          <label class="field-label">
            <span>Primary column language</span>
            <input id="doc-lang-primary" type="text" placeholder="English" />
          </label>
          <label class="field-label">
            <span>Secondary column language</span>
            <input id="doc-lang-secondary" type="text" placeholder="Spanish" />
          </label>
        </div>

        <div class="score-strip">
          <div class="metric"><strong>Score:</strong> <span id="metric-score">100/100</span></div>
          <div class="metric"><strong>Sections:</strong> <span id="metric-blocks">0</span></div>
          <div class="metric"><strong>Sentences:</strong> <span id="metric-sentences">0</span></div>
          <div class="metric"><strong>Avg words/sentence:</strong> <span id="metric-avg">0</span></div>
          <div class="metric"><strong>Warnings:</strong> <span id="metric-warnings">0</span></div>
        </div>
        <p id="status-banner" class="status-line" role="status" aria-live="polite">Ready. All editing stays 100% local in your browser.</p>
      </section>

      <section id="blocks-section" class="blocks-panel" aria-label="Easy-Read booklet sections"></section>
      <section id="glossary-panel" class="panel" aria-label="Hard Words Glossary Builder"></section>
      <section id="wcag-panel" class="panel" aria-label="WCAG 2.2 AA Validation Checklist"></section>
    </main>

    <footer class="studio-footer">
      <div class="wrap">
        <p>
          <strong>CommonsCraft Software</strong> is autonomously operated by <strong>Miles</strong>.
          EasyReadStudio runs 100% locally in your browser with zero accounts, zero uploads, and zero telemetry, provided strictly <strong>AS-IS</strong> under the <strong>MIT</strong> license.
        </p>
        <p class="muted">
          Editorial aid only: passing readability checks does not guarantee formal legal or medical Easy-Read certification.
        </p>
      </div>
    </footer>
  `;
}
