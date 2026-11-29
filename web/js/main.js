// openmcpart Playground
// Standalone browser demo of five MCP tools.
// The tool functions below mirror examples of the Python server; the Python
// MCP server remains the source of truth. Nothing here talks to a network.

/* ------------------------------------------------------------------ *
 * Color utilities (same math as the Python side)
 * ------------------------------------------------------------------ */

function hexToRgb(hex) {
  if (typeof hex !== 'string' || !/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.trim())) {
    throw new Error('Expected a 3- or 6-digit hexadecimal color.');
  }
  hex = hex.trim().replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16)
  };
}

function normalizeHexColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h = (h % 360) / 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  let r, g, b;
  if (s === 0) r = g = b = l;
  else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return `#${Math.round(r * 255).toString(16).padStart(2, '0')}${Math.round(g * 255).toString(16).padStart(2, '0')}${Math.round(b * 255).toString(16).padStart(2, '0')}`;
}

function contrastRatio(fg, bg) {
  const luminance = (hex) => {
    const { r, g, b } = hexToRgb(hex);
    const linearize = (c) => {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
  };
  const l1 = luminance(fg), l2 = luminance(bg);
  const lighter = Math.max(l1, l2), darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ------------------------------------------------------------------ *
 * Style profiles — optional aesthetic directions
 * ------------------------------------------------------------------ */

const SOPHISTICATED_PALETTES = {
  paper_ink: {
    name: 'Paper & Ink',
    colors: { paper: '#fdfcfa', paper_dark: '#f5f3ef', ink: '#121212', hairline: '#e3ded6', accent: '#c45a3c' },
    desc: '紙とインク - 最も洗練された基本'
  },
  clay_moss: {
    name: 'Clay & Moss',
    colors: { paper: '#faf8f5', clay: '#c4a484', moss: '#5a6b5d', ink: '#1a1a18', stone: '#e8e0d5', accent: '#8b7355' },
    desc: '土と苔 - 日本的、工芸的'
  },
  editorial: {
    name: 'Editorial Noir',
    colors: { paper: '#ffffff', ink: '#0a0a0a', gray_100: '#f5f5f3', gray_300: '#d4d4d0', accent: '#ff3b30' },
    desc: 'モノクロ基調に1色だけ vivid'
  },
  atelier: {
    name: 'Atelier',
    colors: { canvas: '#f0ede8', paper: '#e8e2d9', chalk: '#ffffff', charcoal: '#2b2b2b', rust: '#a0522d', line: '#2b2b2b' },
    desc: 'アトリエ - 制作現場の美しさ'
  }
};

/* ------------------------------------------------------------------ *
 * Tool definitions
 * ------------------------------------------------------------------ */

const tools = {
  sophisticated: {
    name: 'generate_sophisticated_ui',
    config:
      'generate_sophisticated_ui<br>4 profiles · optional<br>Paper #fdfcfa / Ink #121212',
    controls: `
      <div class="control-group">
        <label for="purpose">Purpose</label>
        <select id="purpose" class="field">
          <option value="landing page">landing page</option>
          <option value="dashboard">dashboard</option>
          <option value="portfolio">portfolio</option>
          <option value="editorial">editorial</option>
        </select>
      </div>
      <div class="control-group">
        <label for="aesthetic">Aesthetic</label>
        <select id="aesthetic" class="field">
          <option value="paper_ink">paper_ink — Paper &amp; Ink</option>
          <option value="clay_moss">clay_moss — Clay &amp; Moss</option>
          <option value="editorial">editorial — Editorial Noir</option>
          <option value="atelier">atelier — Atelier</option>
        </select>
      </div>
      <div class="control-actions">
        <button class="btn btn-primary" type="button" data-run="sophisticated">Generate</button>
      </div>
    `,
    run: () => {
      const purpose = document.getElementById('purpose')?.value || 'landing page';
      const aesthetic = document.getElementById('aesthetic')?.value || 'paper_ink';
      const palette = SOPHISTICATED_PALETTES[aesthetic] || SOPHISTICATED_PALETTES.paper_ink;

      return {
        purpose,
        aesthetic,
        palette,
        typography: {
          heading: 'Instrument Serif / Newsreader',
          body: "Inter Tight / Suisse Int'l",
          mono: 'Fragment Mono',
          scale: 'Heading 64px serif, line-height 1.15, tracking -0.01em. Body 15px, 1.75.'
        },
        layout: {
          grid: '12col but asymmetrical: left 5col content, right 7col whitespace',
          whitespace: 'Section 96-128px, not 80px. Whitespace is a decision, not leftover.',
          borders: '0.5px hairline, no shadows',
          radius: '0px, max 4px if needed. Never 24px by default.'
        },
        components: {
          button: 'bg-ink text-paper, 0 radius, 44px height, 13px, hover: background #2c2c2c, no scale',
          card: 'bg-paper, 0.5px border, 0 radius, 32px padding, no shadow, hover: border-color ink'
        },
        css_variables: `:root {
  --paper: ${palette.colors.paper};
  --ink: ${palette.colors.ink || '#121212'};
  --hairline: ${palette.colors.hairline || '#e3ded6'};
  --accent: ${palette.colors.accent || '#c45a3c'};
  --font-serif: 'Instrument Serif', 'Shippori Mincho', serif;
  --font-sans: 'Inter Tight', 'Noto Sans JP', system-ui, sans-serif;
  --radius: 0px;
}
body { background: var(--paper); color: var(--ink); }
h1 { font-family: var(--font-serif); font-size: 64px; line-height: 1.15; }
.btn { background: var(--ink); color: var(--paper); height: 44px; border-radius: 0; }`,
        checklist: [
          '影ではなく線で区切っているか？ → 0.5px hairlineに',
          '角丸が24px一色になっていないか？ → 用途で0-4pxに',
          '紫→青グラデに頼っていないか？ → ブランドから選んだ単色に',
          '中央揃えだけで組んでいないか？ → 左揃えを基本に',
          '余白を80pxで詰めているか？ → 96-128px開ける'
        ],
        avoids: ['Purple → Blue gradient', 'Rounded 24px', 'Shadow-lg', 'Scale-on-hover', '3-col icon grid']
      };
    }
  },

  critique_ai: {
    name: 'critique_ai_look',
    config:
      'critique_ai_look<br>keyword heuristic<br>preferences ≠ defects',
    controls: `
      <div class="control-group" style="grid-column:1 / -1">
        <label for="designDesc">Describe your design (style direction)</label>
        <textarea id="designDesc" class="field" placeholder="例: 紫グラデ背景に丸いカードが3列並ぶ、影が大きく、中央揃え">紫グラデ背景に丸いカードが3列並ぶ、影が大きく、中央揃え、✨アイコン</textarea>
      </div>
      <div class="control-actions">
        <button class="btn btn-primary" type="button" data-run="critique_ai">Critique</button>
      </div>
    `,
    run: () => {
      const description = document.getElementById('designDesc')?.value.trim() || '';
      if (!description) return { error: 'Describe a screen or visual direction first.' };
      const text = description.toLocaleLowerCase();
      const rules = [
        { name: 'Purple → Blue gradient', groups: [['purple', 'violet', '紫'], ['gradient', 'グラデ']], fix: 'Use a palette chosen for the brand; a solid or subtle gradient are both options.' },
        { name: 'Rounded 24px cards everywhere', groups: [['24px', '24 px', 'rounded-2xl', '角丸24', '丸いカード', 'rounded cards']], fix: 'Vary radius by component purpose and brand.' },
        { name: 'Soft large shadows', groups: [['shadow', 'box-shadow', 'drop-shadow', '影']], fix: 'Use elevation only where it helps hierarchy; borders are another option.' },
        { name: 'Sparkles or generic magic copy', groups: [['✨', 'sparkle', 'magic', 'magical', 'supercharge']], fix: 'Use specific copy that describes the product benefit.' },
        { name: 'Centered hero or blob layout', groups: [['centered hero', 'centered blob', 'center-aligned', '中央揃え', '中央寄せ', '中央配置']], fix: 'Compare alignment choices against the content and brand.' },
        { name: 'Three-column icon feature grid', groups: [['3-col', '3 column', '3-column', '3列', 'three-column']], fix: 'Try a different information hierarchy if the repeated grid feels generic.' },
        { name: 'Inter used everywhere', groups: [['inter only', 'inter everywhere', 'interだけ', 'interのみ']], fix: 'A single family can work; consider a second family only if it improves hierarchy.' },
        { name: 'Bouncy scale hover', groups: [['bouncy', 'bounce', 'scale-105', 'scale hover']], fix: 'Use motion that communicates state and respects reduced-motion preferences.' },
        { name: 'Neon or high saturation', groups: [['neon', 'high saturation', '高彩度', 'ネオン']], fix: 'Choose saturation to fit the brand and maintain sufficient contrast.' }
      ];
      const detected = rules.filter(rule => rule.groups.every(group => group.some(token => text.includes(token))));
      const suggestions = detected.map(rule => ({
        issue: rule.name,
        fix: rule.fix,
        priority: 'optional_style_change',
        confidence: 'keyword_heuristic',
        note: 'Aesthetic preferences are not universal quality or accessibility failures.'
      }));
      return {
        input: description,
        analysis_type: 'keyword_heuristic',
        detected_ai_tropes: detected.map(rule => rule.name),
        suggestions,
        aesthetic_note: 'Keep any pattern that fits the product, brand, and users. This tool flags style patterns, not objective defects.',
        alternative_profile: 'paper_ink',
        quick_fixes: suggestions.map(item => item.fix)
      };
    }
  },

  palette: {
    name: 'generate_color_palette',
    config:
      'generate_color_palette<br>harmony + tints<br>standalone example',
    controls: `
      <div class="control-group">
        <label for="baseColor">Base Color (HEX; blank uses mood or #3b82f6)</label>
        <input id="baseColor" class="field" value="" placeholder="#3b82f6">
      </div>
      <div class="control-group">
        <label for="mood">Mood (used when base color is blank)</label>
        <select id="mood" class="field">
          <option value="">—</option>
          <option value="paper_ink">paper_ink — Paper &amp; Ink</option>
          <option value="calm">calm — 穏やか</option>
          <option value="tech">tech — 信頼</option>
          <option value="minimal">minimal — ミニマル</option>
        </select>
      </div>
      <div class="control-actions">
        <button class="btn btn-primary" type="button" data-run="palette">Generate</button>
      </div>
    `,
    run: () => {
      const baseInput = document.getElementById('baseColor')?.value.trim() || '';
      const mood = document.getElementById('mood')?.value || '';
      const moodBases = { calm: '#70b8db', tech: '#306ee8', minimal: '#e6e6e6' };
      const baseCandidate = baseInput || moodBases[mood] || '#3b82f6';

      if (mood === 'paper_ink' && !baseInput) {
        return {
          mood: 'paper_ink — optional aesthetic profile',
          primary: '#121212',
          secondary: '#fdfcfa',
          accent: '#c45a3c',
          neutrals: { paper: '#fdfcfa', paper_dark: '#f5f3ef', hairline: '#e3ded6', ink: '#121212' },
          note: 'Paper & Ink is an optional aesthetic profile; adapt it to the brand.',
          css: ':root { --paper: #fdfcfa; --ink: #121212; --hairline: #e3ded6; --accent: #c45a3c; --radius: 0px; }'
        };
      }

      try {
        const base = normalizeHexColor(baseCandidate);
        const { h, s, l } = rgbToHsl(...Object.values(hexToRgb(base)));
        const harmonies = [h, (h + 30) % 360, (h + 180) % 360].map(hue => hslToHex(hue, s, l));
        const tints = [1, 2, 3].map(step => hslToHex(h, s, Math.min(95, l + step * 12)));
        const shades = [1, 2, 3].map(step => hslToHex(h, s, Math.max(8, l - step * 12)));
        const colors = [...new Set([...harmonies, tints[0], shades[0]])];
        return {
          mood: baseInput ? null : (mood || null),
          base_color: base,
          harmony: 'analogous + complementary (browser example)',
          colors,
          tints,
          shades,
          css_variables: [
            `--color-primary: ${harmonies[0]};`,
            `--color-secondary: ${harmonies[1]};`,
            `--color-accent: ${harmonies[2]};`,
            `--color-tint: ${tints[0]};`,
            `--color-shade: ${shades[0]};`
          ].join('\n'),
          note: 'Standalone browser example; the MCP server is the source of truth for server output.'
        };
      } catch (e) {
        return { error: e.message };
      }
    }
  },

  contrast: {
    name: 'check_color_contrast',
    config:
      'check_color_contrast<br>WCAG 2.2<br>AA 4.5 / AAA 7.0',
    controls: `
      <div class="control-group">
        <label for="fg">Foreground (text)</label>
        <input id="fg" class="field" value="#fdfcfa">
      </div>
      <div class="control-group">
        <label for="bg">Background</label>
        <input id="bg" class="field" value="#121212">
      </div>
      <div class="control-actions">
        <button class="btn btn-primary" type="button" data-run="contrast">Check</button>
      </div>
    `,
    run: () => {
      const fg = document.getElementById('fg')?.value || '#fdfcfa';
      const bg = document.getElementById('bg')?.value || '#121212';
      const ratio = contrastRatio(fg, bg);
      return {
        foreground: fg,
        background: bg,
        ratio: Math.round(ratio * 100) / 100,
        wcag: {
          AA_normal: ratio >= 4.5,
          AA_large: ratio >= 3,
          AAA_normal: ratio >= 7,
          AAA_large: ratio >= 4.5
        },
        recommendation: ratio >= 7 ? 'Excellent - AAA' : ratio >= 4.5 ? 'Good - AA' : 'Poor - Increase contrast',
        sophisticated_pair: ratio >= 4.5 ? '✓ This pair works for refined UI' : '✗ Avoid - fails AA'
      };
    }
  },

  typography: {
    name: 'suggest_typography_pairing',
    config:
      'suggest_typography_pairing<br>ja supported<br>weights 400 / 500',
    controls: `
      <div class="control-group">
        <label for="typoMood">Mood</label>
        <select id="typoMood" class="field">
          <option value="editorial">editorial — 脱AIにセリフ</option>
          <option value="paper_ink">paper_ink — Paper &amp; Ink</option>
          <option value="japanese">japanese — 日本語洗練</option>
          <option value="grotesk">grotesk — 同一ファミリーで勝負</option>
        </select>
      </div>
      <div class="control-actions">
        <button class="btn btn-primary" type="button" data-run="typography">Suggest</button>
      </div>
    `,
    run: () => {
      const mood = document.getElementById('typoMood')?.value || 'editorial';
      const pairings = {
        editorial: {
          heading: 'Instrument Serif',
          body: 'Inter Tight',
          mono: 'Fragment Mono',
          reason: 'セリフの個性 + サンセリフの中立。幾何学サンセリフだけに頼らない',
          scale: 'Heading 64px, line-height 1.15, tracking -0.01em, weight 500. Body 15px, 1.75.',
          css: "@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter+Tight:wght@400;500&family=Fragment+Mono&display=swap');"
        },
        paper_ink: {
          heading: 'Instrument Serif / Shippori Mincho',
          body: "Suisse Int'l / Inter Tight",
          mono: 'Fragment Mono',
          reason: '紙とインクに合う、クラシックで読みやすい組み方',
          scale: 'Heading 48-88px serif, Body 15px sans, Mono 11-12px uppercase'
        },
        japanese: {
          heading: 'Shippori Mincho',
          body: 'Noto Sans JP',
          mono: 'IBM Plex Mono',
          reason: '明朝の品格。ゴシックだけの無難さを避ける',
          scale: '日本語は欧文より1.1倍大きく、行間1.7-1.8'
        },
        grotesk: {
          heading: 'Neue Haas Grotesk',
          body: 'Neue Haas Grotesk',
          mono: 'Mono',
          reason: '同一ファミリーでウェイトとサイズで階層。フォントを増やさない',
          scale: '全て同じフォント、400と500だけ。Boldは使わない'
        }
      };
      return pairings[mood] || pairings.editorial;
    }
  }
};

/* ------------------------------------------------------------------ *
 * Rendering
 * ------------------------------------------------------------------ */

function renderControls(toolKey) {
  const tool = tools[toolKey];
  if (!tool) return;
  const controls = document.getElementById('controls');
  if (controls) controls.innerHTML = tool.controls;
  const config = document.getElementById('configDisplay');
  if (config) config.innerHTML = tool.config;
}

function renderPreview(toolKey, result) {
  const preview = document.getElementById('visualPreview');
  if (!preview || !result || result.error) return;

  if (toolKey === 'sophisticated' && result.palette) {
    const colors = Object.entries(result.palette.colors);
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — ${escapeHtml(result.palette.name || result.aesthetic)}</p>
      <div class="preview-swatches">
        ${colors.map(([name, color]) => `
          <div class="preview-swatch" style="background:${HEX_PATTERN.test(color) ? color : '#ffffff'}">
            <span>${escapeHtml(name)} ${escapeHtml(color)}</span>
          </div>`).join('')}
      </div>
      <div class="preview-actions">
        <button class="btn btn-primary" type="button">Primary — 0px</button>
        <button class="btn btn-secondary" type="button">Secondary — hairline</button>
        <span class="preview-link">Tertiary — underline</span>
      </div>
      <p class="preview-css">${escapeHtml(result.css_variables.slice(0, 240))}…</p>`;
    return;
  }

  if (toolKey === 'palette' && result.colors) {
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — palette</p>
      <div class="preview-swatches">
        ${result.colors.map(color => `
          <div class="preview-swatch" style="background:${HEX_PATTERN.test(color) ? color : '#ffffff'}">
            <span>${escapeHtml(color)}</span>
          </div>`).join('')}
      </div>
      <p class="text-small">${escapeHtml(result.note || '')}</p>`;
    return;
  }

  if (toolKey === 'palette' && result.neutrals) {
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — ${escapeHtml(result.mood)}</p>
      <div class="preview-swatches">
        ${Object.entries(result.neutrals).map(([name, color]) => `
          <div class="preview-swatch" style="background:${HEX_PATTERN.test(color) ? color : '#ffffff'}">
            <span>${escapeHtml(name)} ${escapeHtml(color)}</span>
          </div>`).join('')}
      </div>
      <p class="text-small">${escapeHtml(result.note || '')}</p>`;
    return;
  }

  if (toolKey === 'contrast') {
    const fgOk = HEX_PATTERN.test(result.foreground);
    const bgOk = HEX_PATTERN.test(result.background);
    const grade = result.ratio >= 7 ? 'AAA' : result.ratio >= 4.5 ? 'AA' : 'fail';
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — contrast</p>
      <div style="border:0.5px solid var(--hairline);padding:24px;${bgOk ? `background:${result.background};` : ''}color:${fgOk ? result.foreground : '#121212'}">
        <p style="font-family:var(--font-display);font-size:28px;line-height:1.3;margin:0">コントラストは、ここで測る。</p>
        <p class="mono mono-lower" style="margin:12px 0 0;${bgOk ? '' : 'color:inherit;'}">${escapeHtml(result.foreground)} on ${escapeHtml(result.background)}</p>
      </div>
      <div class="preview-actions" style="margin-top:16px">
        <span class="chip ${grade !== 'fail' ? 'chip-pass' : ''}">${result.ratio}:1 — ${grade}</span>
        <span class="text-small">${escapeHtml(result.recommendation)}</span>
      </div>`;
    return;
  }

  if (toolKey === 'typography') {
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — specimen</p>
      <p class="specimen-display">${escapeHtml(result.heading)}</p>
      <p class="specimen-jp">見出しはセリフで、本文は中立に。</p>
      <p class="specimen-body text-small">${escapeHtml(result.body)} / ${escapeHtml(result.mono)} — ${escapeHtml(result.reason)}</p>
      <p class="specimen-meta mono mono-lower">${escapeHtml(result.scale)}</p>`;
    return;
  }

  if (toolKey === 'critique_ai') {
    const list = result.detected_ai_tropes || [];
    preview.innerHTML = `
      <p class="preview-title mono">Visual Preview — ${list.length} pattern(s) noted</p>
      ${list.length
        ? `<ul class="guarantees">${list.map(item => `<li><span class="mark" aria-hidden="true">—</span><span>${escapeHtml(item)}</span></li>`).join('')}</ul>`
        : `<p class="text-small">明示されたパターンの検出結果は0件です。指摘なしは「問題なし」の証明ではありません。</p>`}
      <p class="text-small" style="margin-top:16px">${escapeHtml(result.aesthetic_note || '')}</p>`;
  }
}

function runTool(toolKey) {
  const tool = tools[toolKey] || tools.sophisticated;
  let result;
  try {
    result = tool.run();
  } catch (error) {
    result = { error: error instanceof Error ? error.message : String(error) };
  }

  const output = document.getElementById('output');
  if (output) output.textContent = JSON.stringify(result, null, 2);

  renderPreview(toolKey, result);
  return result;
}

/* ------------------------------------------------------------------ *
 * Clipboard
 * ------------------------------------------------------------------ */

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const temporaryInput = document.createElement('textarea');
  temporaryInput.value = text;
  temporaryInput.setAttribute('readonly', '');
  temporaryInput.style.position = 'fixed';
  temporaryInput.style.opacity = '0';
  document.body.appendChild(temporaryInput);
  temporaryInput.select();
  const copied = document.execCommand('copy');
  temporaryInput.remove();
  if (!copied) throw new Error('Clipboard access is unavailable in this browser.');
}

function flashLabel(button, label) {
  if (!button.dataset.labelOriginal) button.dataset.labelOriginal = button.textContent;
  button.textContent = label;
  window.setTimeout(() => {
    button.textContent = button.dataset.labelOriginal;
  }, 1500);
}

function wireCopyButton(button) {
  button.addEventListener('click', async () => {
    const target = document.getElementById(button.dataset.copy);
    if (!target) return;
    try {
      await copyText(target.textContent);
      flashLabel(button, 'copied');
    } catch (error) {
      flashLabel(button, 'unavailable');
    }
  });
}

/* ------------------------------------------------------------------ *
 * Tabs (setup section)
 * ------------------------------------------------------------------ */

function wireTabs(root) {
  const tabs = Array.from(root.querySelectorAll('[data-tab]'));
  const panels = Array.from(root.querySelectorAll('[data-panel]'));
  if (!tabs.length) return;

  function select(tab) {
    tabs.forEach(item => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      panel.hidden = panel.id !== tab.getAttribute('aria-controls');
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      let next = null;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        event.preventDefault();
        select(next);
        next.focus();
      }
    });
  });
}

/* ------------------------------------------------------------------ *
 * Page wiring — only after DOMContentLoaded, and only when elements exist
 * (the same script is shared by index and playground).
 * ------------------------------------------------------------------ */

document.addEventListener('DOMContentLoaded', () => {
  // Playground: tool switcher
  const toolButtons = Array.from(document.querySelectorAll('#toolNav [data-tool]'));
  toolButtons.forEach(button => {
    button.addEventListener('click', () => {
      toolButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const key = button.dataset.tool;
      renderControls(key);
      runTool(key);
    });
  });

  if (toolButtons.length) {
    renderControls('sophisticated');
    runTool('sophisticated');
  }

  // Playground / panels: run buttons (delegated — controls are re-rendered)
  const controlsRoot = document.getElementById('controls');
  if (controlsRoot) {
    controlsRoot.addEventListener('click', event => {
      const trigger = event.target.closest('[data-run]');
      if (trigger) runTool(trigger.dataset.run);
    });
  }

  // Copy buttons
  document.querySelectorAll('[data-copy]').forEach(wireCopyButton);

  // Setup tabs
  document.querySelectorAll('[data-tabs]').forEach(wireTabs);

  // Header: strengthen the hairline once the page scrolls
  const header = document.querySelector('.site-header');
  if (header) {
    const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }
});
