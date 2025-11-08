import "./style.css";

import { Chart, PieController, ArcElement, Tooltip, Legend } from "chart.js";
Chart.register(PieController, ArcElement, Tooltip, Legend);

interface SectorSummary {
  asOf: string;
  labels: string[];
  values: string[];
}

interface Company {
  rank: number;
  name: string;
  ticker: string;
  weight: string;
  sector: string;
  industry: string;
}

interface AggregatedSource {
  asOf: string;
  sectors: { sector: string; total_percent: string; companies: Company[] }[];
}

type CompaniesBySector = Map<string, Company[]>;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

const today = new Date().toISOString().slice(0, 10);
const URL = "https://cdn.jsdelivr.net/gh/jsubroto/sp500-sectors-data";

async function fetchJSON<T>(path: string): Promise<T> {
  const url = `${URL}/data/${path}?v=${today}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${r.statusText}`);
  return r.json();
}

function renderHeader(asOf: string) {
  const h = el(
    "h1",
    "text-2xl font-semibold tracking-tight mb-6 text-gray-900",
  );
  h.textContent = `S&P 500 Sectors as of ${asOf}`;
  return h;
}

const SECTOR_COLORS = [
  "#4E79A7",
  "#F28E2B",
  "#E15759",
  "#76B7B2",
  "#59A14F",
  "#EDC949",
  "#AF7AA1",
  "#FF9DA7",
  "#9C755F",
  "#BAB0AC",
  "#86BC26",
];

function renderChart(labels: string[], values: string[]) {
  const div = el("div", "mx-auto mb-6 w-80");
  const canvas = el("canvas");
  new Chart(canvas, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: values.map(Number),
          backgroundColor: SECTOR_COLORS.slice(0, labels.length),
        },
      ],
    },
    options: {
      animation: false,
    },
  });
  div.append(canvas);
  return div;
}

function companiesPanel(sector: string, companies: Company[]): HTMLElement {
  const wrap = el("div");

  if (!companies.length) {
    wrap.className =
      "text-red-700 bg-red-50 border border-red-200 rounded-md p-3";
    wrap.textContent = `No companies found for ${sector}.`;
    return wrap;
  }

  const table = el("table", "w-full border-collapse text-sm");
  const thead = el("thead");
  thead.innerHTML = `
    <tr class="bg-gray-50 font-semibold text-left border-b">
      <th class="px-3 py-2">Rank</th>
      <th class="px-3 py-2">Company</th>
      <th class="px-3 py-2">Ticker</th>
      <th class="px-3 py-2 text-right">S&P 500 Percent</th>
      <th class="px-3 py-2">Industry</th>
    </tr>
  `;

  const tbody = el("tbody");
  for (const { rank, name, ticker, weight, industry } of companies) {
    const tr = el("tr", "border-b hover:bg-gray-50");
    tr.innerHTML = `
      <td class="px-3 py-2 text-right tabular-nums">${rank}</td>
      <td class="px-3 py-2">${name}</td>
      <td class="px-3 py-2">
        <a class="text-blue-600 hover:underline" href="https://finance.yahoo.com/quote/${ticker}" target="_blank" rel="noopener noreferrer">${ticker}</a>
      </td>
      <td class="px-3 py-2 text-right tabular-nums">${weight}</td>
      <td class="px-3 py-2">${industry}</td>
    `;
    tbody.append(tr);
  }

  table.append(thead, tbody);
  wrap.append(table);
  return wrap;
}

function indicator(color: string) {
  const s = el("span", "w-3 h-3 rounded-full mr-2 border border-black/20");
  s.style.backgroundColor = color;
  return s;
}

function renderSectors(
  labels: string[],
  values: string[],
  bySectorPromise: Promise<CompaniesBySector>,
): HTMLElement {
  const container = el(
    "div",
    "flex flex-col border border-gray-200 rounded-lg shadow-sm",
  );

  labels.forEach((label, i) => {
    const details = el("details", "border-b");

    const summary = el(
      "summary",
      "cursor-pointer px-4 py-3 font-semibold flex justify-between items-center",
    );

    const left = el("span", "flex items-center");
    left.append(indicator(SECTOR_COLORS[i]), document.createTextNode(label));

    const right = el("span");
    right.textContent = `${Number(values[i]).toFixed(2)}%`;
    summary.append(left, right);

    const placeholder = el("div", "text-gray-500 italic text-center py-4");
    placeholder.textContent = "Preparing companies…";

    details.append(summary, placeholder);

    details.addEventListener(
      "toggle",
      async () => {
        if (!details.open || !placeholder.isConnected) return;
        placeholder.textContent = "Loading…";
        try {
          const map = await bySectorPromise;
          placeholder.replaceWith(companiesPanel(label, map.get(label) ?? []));
        } catch {
          placeholder.textContent = "Failed to load.";
          placeholder.className =
            "text-red-700 bg-red-50 border border-red-200 rounded-md p-3";
        }
      },
      { once: true },
    );

    container.append(details);
  });

  return container;
}

async function prefetchCompanies(): Promise<CompaniesBySector> {
  const { sectors } = await fetchJSON<AggregatedSource>("source-us500.json");
  return new Map(sectors.map(({ sector, companies }) => [sector, companies]));
}

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app not found");

async function main(app: HTMLDivElement) {
  app.className = "max-w-3xl mx-auto p-4 sm:p-6";

  const { asOf, labels, values } =
    await fetchJSON<SectorSummary>("sectors.json");

  app.append(renderHeader(asOf), renderChart(labels, values));

  const bySectorPromise = prefetchCompanies().catch(() => new Map());
  app.append(renderSectors(labels, values, bySectorPromise));
}

main(app).catch(() => {
  const div = el(
    "div",
    "text-red-700 bg-red-50 border border-red-200 rounded-md p-3",
  );
  div.textContent = "Something went wrong.";
  app.append(div);
});
