/**
 * Dashboard Analisis Debut & Kesuksesan Grup K-Pop
 * Pertemuan 14 — Visualisasi Data
 *
 * Fitur utama:
 * - Pemuatan otomatis data/kpop_debut.csv dengan fallback ke data/kpop_debut_sample.json
 * - Helper normalisasi angka anti-NaN (menangani "1.2B", "500M", koma ribuan, dsb.)
 * - Tema arsip editorial minimalis (1 aksen utama #e11d74), sinkronisasi Pie Chart,
 *   filter generasi, tombol Reset, dan tabel Top 10 dengan 2 kolom sticky kiri.
 */

(function () {
  "use strict";

  /* =========================================================================
     Konfigurasi Global & Palet Editorial (1 Aksen Utama + Netral Tegas)
     ========================================================================= */

  const DATA_SOURCES = {
    csv: "./data/kpop_debut.csv",
    json: "./data/kpop_debut_sample.json"
  };

  const EDITORIAL_THEME = {
    accent: "#e11d74",
    accentDark: "#9f1239",
    accentHover: "#be125c",
    accentFill: "rgba(225, 29, 116, 0.08)",
    textPrimary: "#111114",
    textAxis: "#4b5563",
    textMuted: "#6b7280",
    gridLine: "rgba(17, 17, 20, 0.08)",
    axisBorder: "#d4d4d8",
    surfaceCard: "#ffffff",
    pointCenter: "#ffffff",
    tooltipBg: "#111114",
    tooltipTitle: "#ffffff",
    tooltipBody: "#e4e4e7",
    tooltipBorder: "#27272a"
  };

  const GENERATION_ORDER = ["Gen 1", "Gen 2", "Gen 3", "Gen 4", "Gen 5"];

  const GENERATION_META = {
    "Gen 1": {
      label: "Gen 1 (Pra-2003)",
      color: "#d4d4d8",
      faded: "rgba(212, 212, 216, 0.35)",
      badgeClass: "gen-badge-1"
    },
    "Gen 2": {
      label: "Gen 2 (2003–2011)",
      color: "#71717a",
      faded: "rgba(113, 113, 122, 0.22)",
      badgeClass: "gen-badge-2"
    },
    "Gen 3": {
      label: "Gen 3 (2012–2017)",
      color: "#e11d74",
      faded: "rgba(225, 29, 116, 0.2)",
      badgeClass: "gen-badge-3"
    },
    "Gen 4": {
      label: "Gen 4 (2018–2022)",
      color: "#f472b6",
      faded: "rgba(244, 114, 182, 0.24)",
      badgeClass: "gen-badge-4"
    },
    "Gen 5": {
      label: "Gen 5 (2023–2025)",
      color: "#18181b",
      faded: "rgba(24, 24, 27, 0.2)",
      badgeClass: "gen-badge-5"
    }
  };

  const FILTERABLE_GENERATIONS = new Set(["Gen 2", "Gen 3", "Gen 4", "Gen 5"]);

  const METRIC_CONFIG = {
    youtube_views: {
      key: "youtube_views",
      shortLabel: "YouTube Views",
      fullLabel: "YouTube Views",
      axisLabel: "YouTube Views",
      unit: "views",
      color: EDITORIAL_THEME.accent,
      colorTop: EDITORIAL_THEME.accentDark,
      colorHover: EDITORIAL_THEME.accentHover,
      areaFill: EDITORIAL_THEME.accentFill
    },
    music_show_wins: {
      key: "music_show_wins",
      shortLabel: "Music Show Wins",
      fullLabel: "Music Show Wins",
      axisLabel: "Music Show Wins (trofi)",
      unit: "trofi",
      color: EDITORIAL_THEME.accent,
      colorTop: EDITORIAL_THEME.accentDark,
      colorHover: EDITORIAL_THEME.accentHover,
      areaFill: EDITORIAL_THEME.accentFill
    },
    physical_sales: {
      key: "physical_sales",
      shortLabel: "Album Sales",
      fullLabel: "Album Sales",
      axisLabel: "Album Sales (eksemplar)",
      unit: "eksemplar",
      color: EDITORIAL_THEME.accent,
      colorTop: EDITORIAL_THEME.accentDark,
      colorHover: EDITORIAL_THEME.accentHover,
      areaFill: EDITORIAL_THEME.accentFill
    }
  };

  const state = {
    allGroups: [],
    generation: "ALL",
    metric: "youtube_views",
    lineMode: "count", // "count" | "average"
    sourceLabel: "",
    charts: {
      bar: null,
      line: null,
      pie: null
    }
  };

  /* =========================================================================
     Helper Normalisasi Angka (Anti-NaN)
     ========================================================================= */

  /**
   * Menormalisasi angka murni, string koma ribuan, singkatan ("1.2B", "500M",
   * "45.5K", "1,2M"), atau nilai kosong/N/A menjadi angka finite yang aman.
   *
   * @param {number|string|null|undefined} value
   * @returns {number}
   */
  function normalizeNumber(value) {
    if (typeof value === "number") {
      return Number.isFinite(value) ? value : 0;
    }
    if (value === null || value === undefined) {
      return 0;
    }

    let str = String(value).trim();
    if (!str) {
      return 0;
    }

    const lower = str.toLowerCase();
    if (
      lower === "n/a" ||
      lower === "na" ||
      lower === "null" ||
      lower === "undefined" ||
      lower === "unknown" ||
      lower === "-" ||
      lower === "—" ||
      lower === "none"
    ) {
      return 0;
    }

    let multiplier = 1;
    const suffixRules = [
      { regex: /(?:trillion|triliun|t)\s*\+?$/i, factor: 1e12 },
      { regex: /(?:billion|miliar|milyar|b)\s*\+?$/i, factor: 1e9 },
      { regex: /(?:million|juta|jt|m)\s*\+?$/i, factor: 1e6 },
      { regex: /(?:thousand|ribu|rb|k)\s*\+?$/i, factor: 1e3 }
    ];

    for (const rule of suffixRules) {
      if (rule.regex.test(str)) {
        multiplier = rule.factor;
        str = str.replace(rule.regex, "").trim();
        break;
      }
    }

    str = str.replace(/[^0-9.,-]/g, "");
    if (!str || str === "-" || str === "." || str === ",") {
      return 0;
    }

    const hasComma = str.includes(",");
    const hasDot = str.includes(".");

    if (hasComma && hasDot) {
      if (str.lastIndexOf(",") > str.lastIndexOf(".")) {
        str = str.replace(/\./g, "").replace(",", ".");
      } else {
        str = str.replace(/,/g, "");
      }
    } else if (hasComma) {
      const parts = str.split(",");
      const isThousandsFormat =
        parts.length > 2 || (parts.length === 2 && parts[1].length === 3);
      str = isThousandsFormat ? str.replace(/,/g, "") : str.replace(",", ".");
    } else if (hasDot) {
      const parts = str.split(".");
      if (parts.length > 2) {
        str = str.replace(/\./g, "");
      }
    }

    const parsed = Number.parseFloat(str);
    if (!Number.isFinite(parsed)) {
      return 0;
    }

    const scaled = parsed * multiplier;
    return Number.isFinite(scaled) ? scaled : 0;
  }

  function extractDebutYear(rawDate, rawYear) {
    const yearNum = normalizeNumber(rawYear);
    if (yearNum >= 1990 && yearNum <= 2030) {
      return Math.round(yearNum);
    }

    if (rawDate !== null && rawDate !== undefined) {
      const match = String(rawDate).match(/(19\d{2}|20\d{2})/);
      if (match) {
        return Number.parseInt(match[1], 10);
      }
    }
    return 0;
  }

  function classifyGeneration(debutYear, rawGeneration) {
    if (rawGeneration) {
      const normalized = String(rawGeneration).trim();
      if (GENERATION_META[normalized]) {
        return normalized;
      }
      const match = normalized.match(/([1-5])/);
      if (match) {
        return `Gen ${match[1]}`;
      }
    }

    if (debutYear > 0 && debutYear < 2003) return "Gen 1";
    if (debutYear >= 2003 && debutYear <= 2011) return "Gen 2";
    if (debutYear >= 2012 && debutYear <= 2017) return "Gen 3";
    if (debutYear >= 2018 && debutYear <= 2022) return "Gen 4";
    return "Gen 5";
  }

  /* =========================================================================
     Helper Pemformatan Angka & Teks (Bahasa Indonesia)
     ========================================================================= */

  const intFormatter = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0
  });

  const decFormatter = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  function formatInteger(num) {
    const safe = normalizeNumber(num);
    return intFormatter.format(Math.round(safe));
  }

  function formatCompact(num) {
    const safe = normalizeNumber(num);
    const abs = Math.abs(safe);
    if (abs >= 1e9) {
      return `${decFormatter.format(safe / 1e9)} Miliar`;
    }
    if (abs >= 1e6) {
      return `${decFormatter.format(safe / 1e6)} Juta`;
    }
    if (abs >= 1e3) {
      return `${decFormatter.format(safe / 1e3)} Ribu`;
    }
    return formatInteger(safe);
  }

  function formatAxisTick(num) {
    const safe = normalizeNumber(num);
    const abs = Math.abs(safe);
    if (abs >= 1e9) {
      return `${decFormatter.format(safe / 1e9)} Mlr`;
    }
    if (abs >= 1e6) {
      return `${decFormatter.format(safe / 1e6)} Jt`;
    }
    if (abs >= 1e3) {
      return `${decFormatter.format(safe / 1e3)} Rb`;
    }
    return formatInteger(safe);
  }

  function formatMetricValue(num, metricKey) {
    const safe = normalizeNumber(num);
    const cfg = METRIC_CONFIG[metricKey] || METRIC_CONFIG.youtube_views;
    if (metricKey === "music_show_wins") {
      return `${formatInteger(safe)} ${cfg.unit}`;
    }
    return `${formatCompact(safe)} ${cfg.unit}`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* =========================================================================
     Parser CSV (RFC-4180) & Normalisasi Record Dataset
     ========================================================================= */

  function parseCSV(csvText) {
    const cleaned = String(csvText || "").replace(/^\uFEFF/, "");
    const rows = [];
    let currentRow = [];
    let currentField = "";
    let inQuotes = false;

    for (let i = 0; i < cleaned.length; i += 1) {
      const char = cleaned[i];
      const next = cleaned[i + 1];

      if (inQuotes) {
        if (char === '"' && next === '"') {
          currentField += '"';
          i += 1;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          currentField += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (char === "\r" && next === "\n") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
        i += 1;
      } else if (char === "\n" || char === "\r") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      rows.push(currentRow);
    }

    if (rows.length < 2) {
      return [];
    }

    const headers = rows[0].map((h) => h.trim());
    const objects = [];

    for (let r = 1; r < rows.length; r += 1) {
      const row = rows[r];
      if (!row || row.every((cell) => !cell || !cell.trim())) {
        continue;
      }
      const record = {};
      for (let c = 0; c < headers.length; c += 1) {
        const key = headers[c];
        if (key) {
          record[key] = row[c] !== undefined ? row[c].trim() : "";
        }
      }
      objects.push(record);
    }

    return objects;
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }

    const groupName = String(
      raw.group_name ?? raw.group ?? raw.name ?? raw.Group ?? ""
    ).trim();

    if (!groupName) {
      return null;
    }

    const debutDate = String(raw.debut_date ?? raw.debutDate ?? "").trim();
    const debutYear = extractDebutYear(debutDate, raw.debut_year ?? raw.debutYear);
    if (!debutYear) {
      return null;
    }

    const companyRaw = String(raw.company ?? raw.agency ?? "Tidak diketahui").trim();
    const company =
      companyRaw && companyRaw.toUpperCase() !== "N/A" ? companyRaw : "Independen / N/A";

    return {
      group_name: groupName,
      company,
      status: String(raw.status ?? "Active").trim() || "Active",
      group_type: String(raw.group_type ?? raw.type ?? "K-Pop Group").trim() || "K-Pop Group",
      debut_date: debutDate || `${debutYear}-01-01`,
      debut_year: debutYear,
      generation: classifyGeneration(debutYear, raw.generation),
      youtube_views: normalizeNumber(
        raw.organic_youtube_views ?? raw.youtube_views ?? raw.youtubeViews ?? raw.views
      ),
      music_show_wins: normalizeNumber(
        raw.music_show_awards ?? raw.music_show_wins ?? raw.musicShowWins ?? raw.wins
      ),
      physical_sales: normalizeNumber(
        raw.physical_sales ?? raw.album_sales ?? raw.physicalSales ?? raw.sales
      ),
      end_year_awards: normalizeNumber(raw.end_year_awards ?? raw.endYearAwards),
      paks: normalizeNumber(raw.paks),
      sun_sign: String(raw.sun_sign ?? raw.zodiac ?? "Unknown").trim() || "Unknown",
      moon_phase: String(raw.moon_phase ?? "Unknown").trim() || "Unknown",
      time_reliability: String(raw.time_reliability ?? "Unknown").trim() || "Unknown"
    };
  }

  /* =========================================================================
     Pemuatan Dataset (CSV Utama + Fallback JSON Sampel)
     ========================================================================= */

  async function loadDataset() {
    try {
      const csvResponse = await fetch(DATA_SOURCES.csv, { cache: "no-store" });
      if (csvResponse.ok) {
        const csvText = await csvResponse.text();
        const parsedRows = parseCSV(csvText);
        const normalized = parsedRows.map(normalizeRecord).filter(Boolean);
        if (normalized.length > 0) {
          return {
            records: normalized,
            sourceFile: "data/kpop_debut.csv",
            sourceType: "CSV Kaggle Lengkap"
          };
        }
      }
    } catch (_csvError) {
      // Lanjut secara halus ke fallback JSON tanpa error konsol
    }

    const jsonResponse = await fetch(DATA_SOURCES.json, { cache: "no-store" });
    if (!jsonResponse.ok) {
      throw new Error("Gagal memuat file dataset CSV maupun JSON sampel.");
    }
    const jsonPayload = await jsonResponse.json();
    const rawArray = Array.isArray(jsonPayload)
      ? jsonPayload
      : Array.isArray(jsonPayload.groups)
        ? jsonPayload.groups
        : [];
    const normalized = rawArray.map(normalizeRecord).filter(Boolean);

    if (normalized.length === 0) {
      throw new Error("Dataset tidak memiliki baris grup K-Pop yang valid.");
    }

    return {
      records: normalized,
      sourceFile: "data/kpop_debut_sample.json",
      sourceType: "JSON Sampel"
    };
  }

  /* =========================================================================
     Pemrosesan Filter & Agregasi Data
     ========================================================================= */

  function getFilteredGroups() {
    if (state.generation === "ALL") {
      return state.allGroups;
    }
    return state.allGroups.filter((g) => g.generation === state.generation);
  }

  function getActiveGenerationLabel() {
    if (state.generation === "ALL") {
      return "Semua Generasi";
    }
    return GENERATION_META[state.generation]?.label || state.generation;
  }

  function computeKPIs(groups) {
    const totalGroups = groups.length;
    let totalWins = 0;
    let boyCount = 0;
    let girlCount = 0;
    let coedCount = 0;
    let pre2003Count = 0;
    let topViewsGroup = null;
    let minYear = Infinity;
    let maxYear = -Infinity;

    for (const g of groups) {
      totalWins += g.music_show_wins;
      const typeLower = g.group_type.toLowerCase();
      if (typeLower.includes("boy")) boyCount += 1;
      else if (typeLower.includes("girl")) girlCount += 1;
      else coedCount += 1;

      if (g.debut_year < 2003) pre2003Count += 1;

      if (!topViewsGroup || g.youtube_views > topViewsGroup.youtube_views) {
        topViewsGroup = g;
      }

      if (g.debut_year < minYear) minYear = g.debut_year;
      if (g.debut_year > maxYear) maxYear = g.debut_year;
    }

    return {
      totalGroups,
      boyCount,
      girlCount,
      coedCount,
      pre2003Count,
      totalWins,
      avgWins: totalGroups > 0 ? totalWins / totalGroups : 0,
      topViewsGroup,
      minYear: Number.isFinite(minYear) ? minYear : 0,
      maxYear: Number.isFinite(maxYear) ? maxYear : 0
    };
  }

  function getTopGroups(groups, metricKey, limit = 10) {
    return [...groups]
      .sort((a, b) => {
        const diff = b[metricKey] - a[metricKey];
        if (diff !== 0) return diff;
        return b.youtube_views - a.youtube_views;
      })
      .slice(0, limit);
  }

  function buildYearlySeries(groups, metricKey) {
    const yearMap = new Map();

    for (const g of groups) {
      if (!yearMap.has(g.debut_year)) {
        yearMap.set(g.debut_year, {
          year: g.debut_year,
          count: 0,
          metricSum: 0,
          groups: []
        });
      }
      const entry = yearMap.get(g.debut_year);
      entry.count += 1;
      entry.metricSum += g[metricKey];
      entry.groups.push(g);
    }

    const sorted = [...yearMap.values()].sort((a, b) => a.year - b.year);
    return sorted.map((item) => {
      const topExamples = [...item.groups]
        .sort((a, b) => b[metricKey] - a[metricKey])
        .slice(0, 3)
        .map((g) => g.group_name);

      return {
        year: item.year,
        count: item.count,
        average: item.count > 0 ? item.metricSum / item.count : 0,
        examples: topExamples
      };
    });
  }

  function buildGenerationDistribution(groups) {
    const counts = new Map();
    for (const gen of GENERATION_ORDER) {
      counts.set(gen, { generation: gen, count: 0, totalViews: 0, totalWins: 0 });
    }

    for (const g of groups) {
      if (!counts.has(g.generation)) {
        counts.set(g.generation, { generation: g.generation, count: 0, totalViews: 0, totalWins: 0 });
      }
      const bucket = counts.get(g.generation);
      bucket.count += 1;
      bucket.totalViews += g.youtube_views;
      bucket.totalWins += g.music_show_wins;
    }

    return [...counts.values()].filter((entry) => entry.count > 0);
  }

  /* =========================================================================
     Rendering UI (Ticker, KPI, Ringkasan, Tabel, Catatan Metodologi)
     ========================================================================= */

  function renderTicker(allGroups) {
    const primary = document.getElementById("tickerTrackPrimary");
    const clone = document.getElementById("tickerTrackClone");
    if (!primary || !clone || !allGroups.length) return;

    const kpi = computeKPIs(allGroups);
    const totalSales = allGroups.reduce((acc, g) => acc + g.physical_sales, 0);
    const topLabel = kpi.topViewsGroup
      ? `${escapeHtml(kpi.topViewsGroup.group_name)} (${escapeHtml(formatCompact(kpi.topViewsGroup.youtube_views))})`
      : "N/A";

    const items = [
      `<span class="ticker-item"><span class="ticker-dot"></span>ARSIP DEBUT K-POP &bull; ${kpi.minYear}–${kpi.maxYear}</span>`,
      `<span class="ticker-item">${formatInteger(kpi.totalGroups)} GRUP</span>`,
      `<span class="ticker-item">${formatInteger(kpi.totalWins)} MUSIC SHOW WINS</span>`,
      `<span class="ticker-item">ALBUM SALES: ${escapeHtml(formatCompact(totalSales))}</span>`,
      `<span class="ticker-item">YOUTUBE VIEWS TERTINGGI: ${topLabel}</span>`
    ];

    const markup =
      items.join('<span class="ticker-sep" aria-hidden="true">/</span>') +
      '<span class="ticker-sep" aria-hidden="true">/</span>';

    primary.innerHTML = markup;
    clone.innerHTML = markup;
  }

  function renderKPIs(groups) {
    const kpi = computeKPIs(groups);

    document.getElementById("kpiTotalGroups").textContent = formatInteger(kpi.totalGroups);
    document.getElementById("kpiGroupBreakdown").textContent =
      `${kpi.boyCount} Boy • ${kpi.girlCount} Girl • ${kpi.coedCount} Co-ed`;

    document.getElementById("kpiTotalWins").textContent = formatInteger(kpi.totalWins);
    document.getElementById("kpiAvgWins").textContent =
      `Rata-rata ${decFormatter.format(kpi.avgWins)} per grup`;

    const topGroupEl = document.getElementById("kpiTopGroup");
    const topViewsEl = document.getElementById("kpiTopGroupViews");
    if (kpi.topViewsGroup) {
      topGroupEl.textContent = kpi.topViewsGroup.group_name;
      topGroupEl.title = kpi.topViewsGroup.group_name;
      topViewsEl.textContent =
        `${formatCompact(kpi.topViewsGroup.youtube_views)} views YouTube (${kpi.topViewsGroup.generation})`;
    } else {
      topGroupEl.textContent = "–";
      topViewsEl.textContent = "Belum ada data";
    }

    const yearRangeEl = document.getElementById("kpiYearRange");
    const yearSpanEl = document.getElementById("kpiYearSpan");
    if (kpi.minYear > 0 && kpi.maxYear > 0) {
      yearRangeEl.textContent =
        kpi.minYear === kpi.maxYear ? `${kpi.minYear}` : `${kpi.minYear}–${kpi.maxYear}`;
      const spanYears = kpi.maxYear - kpi.minYear + 1;
      if (kpi.pre2003Count > 0) {
        yearSpanEl.textContent =
          `${spanYears} tahun (termasuk ${kpi.pre2003Count} grup Gen 1 / pra-2003)`;
      } else {
        yearSpanEl.textContent = `${spanYears} tahun periode debut`;
      }
    } else {
      yearRangeEl.textContent = "–";
      yearSpanEl.textContent = "Data tahun belum tersedia";
    }
  }

  function renderDynamicInsight(groups) {
    const el = document.getElementById("dynamicInsightText");
    if (!groups.length) {
      el.textContent = "Tidak ada grup pada filter generasi terpilih.";
      return;
    }

    const metricCfg = METRIC_CONFIG[state.metric];
    const leader = getTopGroups(groups, state.metric, 1)[0];
    const totalMetric = groups.reduce((acc, g) => acc + g[state.metric], 0);
    const avgMetric = totalMetric / groups.length;
    const activeCount = groups.filter((g) => g.status.toLowerCase() === "active").length;
    const activePct = (activeCount / groups.length) * 100;

    el.innerHTML =
      `Dari <strong>${formatInteger(groups.length)} grup</strong> pada ` +
      `<strong>${escapeHtml(getActiveGenerationLabel())}</strong> (${decFormatter.format(activePct)}% aktif), ` +
      `<strong>${escapeHtml(leader.group_name)}</strong> (${leader.debut_year}) mencatat ` +
      `<strong>${escapeHtml(metricCfg.fullLabel)}</strong> tertinggi sebesar ` +
      `<strong>${escapeHtml(formatMetricValue(leader[state.metric], state.metric))}</strong>, ` +
      `dibanding rata-rata kelompok <strong>${escapeHtml(formatMetricValue(avgMetric, state.metric))}</strong>.`;
  }

  function renderTopTable(topGroups) {
    const tbody = document.getElementById("topGroupsTableBody");
    const metricCfg = METRIC_CONFIG[state.metric];
    document.getElementById("tableTitle").textContent = `Daftar Top ${topGroups.length} Grup`;

    const tableSubtitle = document.getElementById("tableSubtitle");
    if (tableSubtitle) {
      tableSubtitle.textContent =
        `Diurutkan berdasarkan ${metricCfg.shortLabel} (${getActiveGenerationLabel()})`;
    }

    if (!topGroups.length) {
      tbody.innerHTML =
        '<tr><td colspan="8" class="table-empty">Tidak ada data untuk ditampilkan.</td></tr>';
      return;
    }

    const rowsHtml = topGroups
      .map((g, index) => {
        const badgeClass = GENERATION_META[g.generation]?.badgeClass || "gen-badge-1";
        return `
          <tr>
            <td class="rank-cell sticky-col sticky-col-rank">${index + 1}</td>
            <td class="group-name-cell sticky-col sticky-col-group">
              ${escapeHtml(g.group_name)}
              <span class="group-type-sub">${escapeHtml(g.group_type)} &middot; ${escapeHtml(g.status)}</span>
            </td>
            <td class="agency-cell" title="${escapeHtml(g.company)}">${escapeHtml(g.company)}</td>
            <td>${g.debut_year}</td>
            <td><span class="gen-badge ${badgeClass}">${escapeHtml(g.generation)}</span></td>
            <td class="num-col ${state.metric === "youtube_views" ? "col-highlight" : ""}" title="${formatInteger(g.youtube_views)} views YouTube">
              ${formatCompact(g.youtube_views)}
            </td>
            <td class="num-col ${state.metric === "music_show_wins" ? "col-highlight" : ""}">
              ${formatInteger(g.music_show_wins)}
            </td>
            <td class="num-col ${state.metric === "physical_sales" ? "col-highlight" : ""}" title="${formatInteger(g.physical_sales)} eksemplar">
              ${formatCompact(g.physical_sales)}
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.innerHTML = rowsHtml;
  }

  function renderAcademicAndAstroNote(groups) {
    const gen1Groups = state.allGroups.filter((g) => g.debut_year < 2003);
    const gen1NoteEl = document.getElementById("gen1Footnote");
    if (gen1Groups.length > 0) {
      const names = gen1Groups.map((g) => `${g.group_name} (${g.debut_year})`).join(", ");
      const minGen1Year = Math.min(...gen1Groups.map((g) => g.debut_year));
      gen1NoteEl.textContent =
        ` Rentang dimulai ${minGen1Year} karena mencakup ${gen1Groups.length} grup Gen 1 / pra-2003 (${names}) saat filter "Semua" aktif.`;
    } else {
      gen1NoteEl.textContent = "";
    }

    const astroListEl = document.getElementById("astroSummaryList");
    if (!groups.length) {
      astroListEl.innerHTML = "<li>Tidak ada data pada filter aktif.</li>";
      return;
    }

    const signCounts = new Map();
    let reliableTimeCount = 0;

    for (const g of groups) {
      if (g.sun_sign && g.sun_sign.toLowerCase() !== "unknown") {
        signCounts.set(g.sun_sign, (signCounts.get(g.sun_sign) || 0) + 1);
      }
      if (
        g.time_reliability.toLowerCase() !== "unreliable" &&
        g.time_reliability.toLowerCase() !== "unknown"
      ) {
        reliableTimeCount += 1;
      }
    }

    const topSigns = [...signCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const topSignsText = topSigns.length
      ? topSigns.map(([sign, cnt]) => `${escapeHtml(sign)} (${cnt})`).join(", ")
      : "Tidak tersedia";

    const reliablePct = decFormatter.format((reliableTimeCount / groups.length) * 100);

    astroListEl.innerHTML = `
      <li><strong>Zodiak debut terbanyak:</strong> ${topSignsText}.</li>
      <li><strong>Metadata jam debut:</strong> ${reliableTimeCount} dari ${groups.length} grup (${reliablePct}%) bersumber dari metadata YouTube; sisanya berbasis tanggal kalender.</li>
    `;
  }

  /* =========================================================================
     Visualisasi Chart.js (Minimalis, 1 Aksen Utama, Tooltip & Sumbu Rapi)
     ========================================================================= */

  function configureChartDefaults() {
    if (typeof Chart === "undefined") return;
    Chart.defaults.font.family = '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    Chart.defaults.color = EDITORIAL_THEME.textAxis;
    Chart.defaults.borderColor = EDITORIAL_THEME.gridLine;

    Chart.defaults.plugins.tooltip.backgroundColor = EDITORIAL_THEME.tooltipBg;
    Chart.defaults.plugins.tooltip.titleColor = EDITORIAL_THEME.tooltipTitle;
    Chart.defaults.plugins.tooltip.bodyColor = EDITORIAL_THEME.tooltipBody;
    Chart.defaults.plugins.tooltip.borderColor = EDITORIAL_THEME.tooltipBorder;
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 11;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
  }

  function renderBarChart(topGroups) {
    const canvas = document.getElementById("topGroupsChart");
    const metricCfg = METRIC_CONFIG[state.metric];
    const genLabel = getActiveGenerationLabel();

    document.getElementById("barChartTitle").textContent =
      `Top ${topGroups.length} Grup — ${metricCfg.shortLabel}`;
    document.getElementById("barChartSubtitle").textContent = `Cakupan: ${genLabel}`;

    const chipEl = document.getElementById("barMetricChip");
    if (chipEl) {
      chipEl.textContent = metricCfg.shortLabel;
    }

    if (state.charts.bar) {
      state.charts.bar.destroy();
    }

    const labels = topGroups.map((g) => g.group_name);
    const values = topGroups.map((g) => g[state.metric]);
    const barColors = topGroups.map((_, idx) =>
      idx === 0 ? metricCfg.colorTop : metricCfg.color
    );

    state.charts.bar = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: metricCfg.shortLabel,
            data: values,
            backgroundColor: barColors,
            hoverBackgroundColor: metricCfg.colorHover,
            borderRadius: 4,
            borderSkipped: false,
            maxBarThickness: 24
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "nearest",
          axis: "y",
          intersect: false
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            align: "end",
            labels: {
              usePointStyle: true,
              pointStyle: "rectRounded",
              boxWidth: 9,
              boxHeight: 9,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" }
            }
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex ?? 0;
                const g = topGroups[idx];
                return g ? `#${idx + 1} ${g.group_name}` : "";
              },
              label: (ctx) => {
                const rawVal = normalizeNumber(ctx.raw);
                if (state.metric === "music_show_wins") {
                  return ` ${metricCfg.shortLabel}: ${formatInteger(rawVal)} trofi`;
                }
                return ` ${metricCfg.shortLabel}: ${formatCompact(rawVal)} (${formatInteger(rawVal)})`;
              },
              afterLabel: (ctx) => {
                const g = topGroups[ctx.dataIndex];
                if (!g) return [];
                return [
                  ` ${g.company} • Debut ${g.debut_year} (${g.generation})`,
                  ` ${g.group_type} • ${g.status} • Sun Sign: ${g.sun_sign}`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: {
              color: EDITORIAL_THEME.gridLine
            },
            border: { display: false },
            title: {
              display: true,
              text: metricCfg.axisLabel,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" },
              padding: { top: 8 }
            },
            ticks: {
              maxTicksLimit: 5,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11 },
              callback: (value) => formatAxisTick(value)
            }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              autoSkip: false,
              color: EDITORIAL_THEME.textPrimary,
              font: { size: 11.5, weight: "600" }
            }
          }
        }
      }
    });
  }

  function renderLineChart(groups) {
    const canvas = document.getElementById("debutTrendChart");
    const metricCfg = METRIC_CONFIG[state.metric];
    const series = buildYearlySeries(groups, state.metric);
    const isCountMode = state.lineMode === "count";

    document.getElementById("lineChartTitle").textContent = isCountMode
      ? "Jumlah Debut Grup per Tahun"
      : `Rata-rata ${metricCfg.shortLabel} per Tahun Debut`;

    document.getElementById("lineChartSubtitle").textContent = isCountMode
      ? `Distribusi tahunan pada ${getActiveGenerationLabel()}`
      : `Rata-rata per angkatan debut pada ${getActiveGenerationLabel()}`;

    if (state.charts.line) {
      state.charts.line.destroy();
    }

    const lineColor = EDITORIAL_THEME.accent;
    const areaColor = EDITORIAL_THEME.accentFill;
    const datasetLabel = isCountMode
      ? "Jumlah Debut"
      : `Rata-rata ${metricCfg.shortLabel}`;

    state.charts.line = new Chart(canvas, {
      type: "line",
      data: {
        labels: series.map((s) => String(s.year)),
        datasets: [
          {
            label: datasetLabel,
            data: series.map((s) => (isCountMode ? s.count : Math.round(s.average))),
            borderColor: lineColor,
            backgroundColor: areaColor,
            fill: true,
            tension: 0.22,
            borderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: EDITORIAL_THEME.pointCenter,
            pointBorderColor: lineColor,
            pointBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            align: "end",
            labels: {
              usePointStyle: true,
              pointStyle: "circle",
              boxWidth: 8,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" }
            }
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const label = items[0]?.label;
                return label ? `Tahun ${label}` : "";
              },
              label: (ctx) => {
                const point = series[ctx.dataIndex];
                if (!point) return "";
                if (isCountMode) {
                  return ` Jumlah debut: ${formatInteger(point.count)} grup`;
                }
                return ` Rata-rata ${metricCfg.shortLabel}: ${formatMetricValue(point.average, state.metric)}`;
              },
              afterLabel: (ctx) => {
                const point = series[ctx.dataIndex];
                if (!point) return [];
                const lines = [];
                if (!isCountMode) {
                  lines.push(` Jumlah grup: ${point.count}`);
                }
                if (point.examples.length > 0) {
                  const extra =
                    point.count > point.examples.length
                      ? ` (+${point.count - point.examples.length} lainnya)`
                      : "";
                  lines.push(` Grup: ${point.examples.join(", ")}${extra}`);
                }
                return lines;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: EDITORIAL_THEME.axisBorder },
            title: {
              display: true,
              text: "Tahun Debut",
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" },
              padding: { top: 8 }
            },
            ticks: {
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11 },
              maxRotation: 45,
              autoSkip: true,
              maxTicksLimit: 12
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: EDITORIAL_THEME.gridLine
            },
            border: { display: false },
            title: {
              display: true,
              text: isCountMode ? "Jumlah Grup" : `Rata-rata ${metricCfg.shortLabel}`,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" },
              padding: { bottom: 6 }
            },
            ticks: {
              precision: isCountMode ? 0 : undefined,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11 },
              callback: (val) => (isCountMode ? formatInteger(val) : formatAxisTick(val))
            }
          }
        }
      }
    });
  }

  function renderPieChart() {
    const canvas = document.getElementById("generationPieChart");
    const distribution = buildGenerationDistribution(state.allGroups);
    const totalAll = state.allGroups.length || 1;

    document.getElementById("pieChartSubtitle").textContent =
      state.generation === "ALL"
        ? `Total ${formatInteger(state.allGroups.length)} grup lintas generasi`
        : `Sorotan aktif: ${state.generation} dari ${formatInteger(state.allGroups.length)} grup`;

    if (state.charts.pie) {
      state.charts.pie.destroy();
    }

    const labels = distribution.map((d) => {
      const pct = decFormatter.format((d.count / totalAll) * 100);
      return `${d.generation} — ${d.count} (${pct}%)`;
    });

    const backgroundColors = distribution.map((d) => {
      const meta = GENERATION_META[d.generation] || GENERATION_META["Gen 1"];
      if (state.generation === "ALL" || state.generation === d.generation) {
        return meta.color;
      }
      return meta.faded;
    });

    const offsets = distribution.map((d) =>
      state.generation !== "ALL" && state.generation === d.generation ? 10 : 0
    );

    state.charts.pie = new Chart(canvas, {
      type: "pie",
      data: {
        labels,
        datasets: [
          {
            label: "Jumlah Grup",
            data: distribution.map((d) => d.count),
            backgroundColor: backgroundColors,
            borderColor: EDITORIAL_THEME.surfaceCard,
            borderWidth: 2,
            hoverOffset: 7,
            offset: offsets
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_event, elements) => {
          if (!elements || elements.length === 0) return;
          const idx = elements[0].index;
          const clickedGen = distribution[idx]?.generation;
          if (!clickedGen) return;

          if (!FILTERABLE_GENERATIONS.has(clickedGen)) {
            setGenerationFilter("ALL");
          } else if (state.generation === clickedGen) {
            setGenerationFilter("ALL");
          } else {
            setGenerationFilter(clickedGen);
          }
        },
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              usePointStyle: true,
              pointStyle: "circle",
              padding: 12,
              color: EDITORIAL_THEME.textAxis,
              font: { size: 11, weight: "600" }
            }
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex ?? 0;
                const d = distribution[idx];
                return d ? GENERATION_META[d.generation]?.label || d.generation : "";
              },
              label: (ctx) => {
                const d = distribution[ctx.dataIndex];
                if (!d) return "";
                const pct = decFormatter.format((d.count / totalAll) * 100);
                return ` ${formatInteger(d.count)} grup (${pct}%)`;
              },
              afterLabel: (ctx) => {
                const d = distribution[ctx.dataIndex];
                if (!d) return [];
                return [
                  ` Total YouTube Views: ${formatCompact(d.totalViews)}`,
                  ` Total Music Show Wins: ${formatInteger(d.totalWins)} trofi`
                ];
              }
            }
          }
        }
      }
    });
  }

  /* =========================================================================
     Sinkronisasi State, Tombol Reset, & Event Handler
     ========================================================================= */

  function syncResetButton() {
    const resetBtn = document.getElementById("resetFilterBtn");
    if (!resetBtn) return;
    const isFiltered = state.generation !== "ALL";
    resetBtn.classList.toggle("is-hidden", !isFiltered);
    resetBtn.setAttribute("aria-hidden", String(!isFiltered));
  }

  function renderDashboard() {
    const filteredGroups = getFilteredGroups();
    const topGroups = getTopGroups(filteredGroups, state.metric, 10);

    syncResetButton();
    renderKPIs(filteredGroups);
    renderDynamicInsight(filteredGroups);
    renderBarChart(topGroups);
    renderLineChart(filteredGroups);
    renderPieChart();
    renderTopTable(topGroups);
    renderAcademicAndAstroNote(filteredGroups);
  }

  function setGenerationFilter(genValue) {
    state.generation = genValue;

    let activePill = null;
    const pills = document.querySelectorAll("#generationFilters .filter-pill");
    pills.forEach((btn) => {
      const isActive = btn.dataset.gen === genValue;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
      if (isActive) {
        activePill = btn;
      }
    });

    if (activePill && typeof activePill.scrollIntoView === "function") {
      activePill.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }

    renderDashboard();
  }

  function setLineMode(modeValue) {
    state.lineMode = modeValue;

    const buttons = document.querySelectorAll("#lineModeToggle .mini-toggle-btn");
    buttons.forEach((btn) => {
      const isActive = btn.dataset.mode === modeValue;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    renderLineChart(getFilteredGroups());
  }

  function showNotice(message, isError = false) {
    const banner = document.getElementById("statusNotice");
    banner.textContent = message;
    banner.classList.remove("is-hidden", "is-error");
    if (isError) {
      banner.classList.add("is-error");
    }
  }

  function bindEvents() {
    const genContainer = document.getElementById("generationFilters");
    genContainer.addEventListener("click", (event) => {
      const btn = event.target.closest(".filter-pill");
      if (!btn || !btn.dataset.gen) return;
      setGenerationFilter(btn.dataset.gen);
    });

    const resetBtn = document.getElementById("resetFilterBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        setGenerationFilter("ALL");
      });
    }

    const metricSelect = document.getElementById("metricSelect");
    metricSelect.addEventListener("change", (event) => {
      const selected = event.target.value;
      if (METRIC_CONFIG[selected]) {
        state.metric = selected;
        renderDashboard();
      }
    });

    const lineToggle = document.getElementById("lineModeToggle");
    lineToggle.addEventListener("click", (event) => {
      const btn = event.target.closest(".mini-toggle-btn");
      if (!btn || !btn.dataset.mode) return;
      setLineMode(btn.dataset.mode);
    });
  }

  /* =========================================================================
     Inisialisasi Aplikasi
     ========================================================================= */

  async function init() {
    bindEvents();

    if (typeof Chart === "undefined") {
      showNotice(
        "Chart.js gagal dimuat dari CDN. Pastikan koneksi internet aktif lalu muat ulang halaman.",
        true
      );
      return;
    }

    configureChartDefaults();

    try {
      const loaded = await loadDataset();
      state.allGroups = loaded.records;
      state.sourceLabel = `${loaded.sourceType} • ${formatInteger(loaded.records.length)} Grup`;

      const badge = document.getElementById("dataSourceBadge");
      if (badge) {
        badge.textContent = state.sourceLabel;
        badge.title = `File aktif: ${loaded.sourceFile}`;
      }

      renderTicker(state.allGroups);
      renderDashboard();
    } catch (error) {
      const badge = document.getElementById("dataSourceBadge");
      if (badge) {
        badge.textContent = "Dataset gagal dimuat";
      }
      showNotice(
        `Dataset gagal dimuat (${error.message}). Jalankan lewat server lokal (Live Server / python -m http.server) atau deploy ke Vercel.`,
        true
      );
    }
  }

  window.KpopDashboardHelpers = {
    normalizeNumber,
    parseCSV,
    classifyGeneration
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
