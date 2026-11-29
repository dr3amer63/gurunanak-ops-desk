import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const rawDir = path.join(root, "data", "synthea-raw");
const outFile = path.join(root, "src", "lib", "data", "synthea-ops.json");

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

async function readCsv(filePath, onRow) {
  const stream = fs.createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  let headers = null;
  for await (const line of rl) {
    if (!line.trim()) continue;
    const cols = parseCsvLine(line);
    if (!headers) {
      headers = cols.map((h) => h.replace(/^\uFEFF/, ""));
      continue;
    }
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? "";
    });
    onRow(row);
  }
}

function isDiabetes(desc) {
  const d = desc.toLowerCase();
  return d.includes("diabetes") || d.includes("diabetic");
}

function isBp(desc) {
  const d = desc.toLowerCase();
  return (
    d.includes("hypertension") ||
    d.includes("blood pressure") ||
    d.includes("hypertensive")
  );
}

function isLabObs(desc) {
  const d = desc.toLowerCase();
  return (
    d.includes("glucose") ||
    d.includes("hemoglobin a1c") ||
    d.includes("hba1c") ||
    d.includes("blood pressure") ||
    d === "diastolic blood pressure" ||
    d === "systolic blood pressure"
  );
}

function phoneFor(index) {
  const n = String(700000000 + index).slice(0, 9);
  return `+2547${n.slice(-8)}`;
}

async function main() {
  if (!fs.existsSync(path.join(rawDir, "patients.csv"))) {
    console.error("Missing data/synthea-raw/patients.csv — unzip Synthea CSV first");
    process.exit(1);
  }

  const patients = [];
  const byId = new Map();

  await readCsv(path.join(rawDir, "patients.csv"), (row) => {
    const id = row.Id || row.ID || row.id;
    if (!id) return;
    const first = row.FIRST || row.First || "";
    const last = row.LAST || row.Last || "";
    const name = `${first} ${last}`.replace(/\s+/g, " ").trim() || "Unknown";
    const p = {
      id: `pt-${patients.length + 1}`,
      syntheaId: id,
      name,
      birthDate: row.BIRTHDATE || row.Birthdate || "",
      gender: row.GENDER || row.Gender || "",
      phone: phoneFor(patients.length + 1),
      language: patients.length % 3 === 0 ? "sw" : "en",
      conditions: [],
    };
    patients.push(p);
    byId.set(id, p);
  });

  const conditionRows = [];
  await readCsv(path.join(rawDir, "conditions.csv"), (row) => {
    const pid = row.PATIENT || row.Patient;
    const desc = row.DESCRIPTION || row.Description || "";
    const p = byId.get(pid);
    if (!p) return;
    if (isDiabetes(desc) || isBp(desc)) {
      if (!p.conditions.includes(desc)) p.conditions.push(desc);
      conditionRows.push({
        patientId: p.id,
        syntheaId: pid,
        description: desc,
        kind: isDiabetes(desc) ? "diabetes" : "blood_pressure",
        start: row.START || row.Start || "",
      });
    }
  });

  const labs = [];
  let labCount = 0;
  await readCsv(path.join(rawDir, "observations.csv"), (row) => {
    if (labCount >= 120) return;
    const pid = row.PATIENT || row.Patient;
    const desc = row.DESCRIPTION || row.Description || "";
    if (!isLabObs(desc)) return;
    const p = byId.get(pid);
    if (!p) return;
    labCount += 1;
    const value = row.VALUE || row.Value || "";
    const unit = row.UNITS || row.Units || "";
    const date = row.DATE || row.Date || new Date().toISOString();
    labs.push({
      patientId: p.id,
      patientName: p.name,
      phone: p.phone,
      testName: desc,
      value: value ? `${value}${unit ? ` ${unit}` : ""}` : undefined,
      unit,
      observedAt: date,
    });
  });

  const withChronic = patients.filter((p) => p.conditions.length > 0);
  const referrals = conditionRows.slice(0, 40).map((c, i) => {
    const p = patients.find((x) => x.id === c.patientId);
    const ages = [72, 48, 36, 24, 18, 12, 8, 5].map((h) => h + i);
    const hoursAgo = ages[i % ages.length];
    const createdAt = new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
    const urgency =
      c.kind === "blood_pressure" && i % 5 === 0
        ? "critical"
        : i % 3 === 0
          ? "high"
          : "routine";
    return {
      patientId: c.patientId,
      patientName: p?.name || "Patient",
      phone: p?.phone || "",
      language: p?.language || "en",
      condition: c.kind,
      urgency,
      campName:
        c.kind === "diabetes"
          ? "Eastlands Diabetes Camp — Nov 2026"
          : "Eastlands BP Camp — Nov 2026",
      status: i % 7 === 0 ? "contacted" : "referred",
      createdAt,
      conditionLabel: c.description,
    };
  });

  const payload = {
    generatedAt: new Date().toISOString(),
    source: "Synthea 100 Sample CSV",
    patients: patients.slice(0, 100),
    chronicPatientCount: withChronic.length,
    referrals,
    labs: labs.slice(0, 80),
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2));
  console.log(
    `Wrote ${payload.patients.length} patients, ${payload.referrals.length} referrals, ${payload.labs.length} labs → ${outFile}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
