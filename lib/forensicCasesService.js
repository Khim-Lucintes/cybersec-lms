import { supabase } from "./supabaseClient";

export const DEFAULT_FORENSIC_CASES = [];

const CASE_OUTPUT_V2_PREFIX = "/*CASE_V2*/";

/**
 * Extract implied filenames (e.g. hosts_seized.txt) from a list of commands
 */
export function inferEvidenceFilesFromCommands(commands = []) {
  const seen = new Set();
  const files = [];
  const fileRegex = /(?:\/evidence\/)?([a-zA-Z0-9._-]+\.(?:txt|log|pcap|dd|raw|db|sqlite|eml|gpx|pf|rar|dat|sql|json|csv|conf|sh|exe))/gi;

  (commands || []).forEach((cmd) => {
    const str = String(cmd || "");
    let match;
    while ((match = fileRegex.exec(str)) !== null) {
      const name = match[1];
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        files.push({ name, size: 2048, perms: "-r--r--r--" });
      }
    }
  });

  return files;
}

/**
 * Parse a case's simulatedOutput field into structured per-command outputs + files.
 * 100% backward-compatible with plain-text simulatedOutput strings!
 */
export function parseCaseTerminalSpec(simulatedOutput = "", hintCommands = []) {
  const raw = typeof simulatedOutput === "string" ? simulatedOutput : "";

  if (raw.startsWith(CASE_OUTPUT_V2_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(CASE_OUTPUT_V2_PREFIX.length));
      const commandOutputs = Array.isArray(parsed.commandOutputs)
        ? parsed.commandOutputs.map((item) => ({
            command: String(item?.command || "").trim(),
            output: String(item?.output || "")
          }))
        : [];
      const explicitFiles = Array.isArray(parsed.files) ? parsed.files : [];
      const inferredFiles = inferEvidenceFilesFromCommands([
        ...(hintCommands || []),
        ...commandOutputs.map((c) => c.command)
      ]);
      const mergedFiles = explicitFiles.length > 0 ? explicitFiles : inferredFiles;

      return {
        isStructured: true,
        files: mergedFiles,
        commandOutputs,
        fallbackOutput: String(parsed.fallbackOutput || "")
      };
    } catch {
      // Fall through to plain-text mode
    }
  }

  return {
    isStructured: false,
    files: inferEvidenceFilesFromCommands(hintCommands),
    commandOutputs: [],
    fallbackOutput: raw
  };
}

/**
 * Serialize structured per-command outputs + optional files into the simulatedOutput text column.
 */
export function serializeCaseTerminalSpec({ files = [], commandOutputs = [], fallbackOutput = "" }) {
  const cleanCommands = (commandOutputs || [])
    .map((item) => ({
      command: String(item?.command || "").trim(),
      output: String(item?.output || "").trim()
    }))
    .filter((item) => item.command || item.output);

  if (cleanCommands.length === 0 && (!files || files.length === 0)) {
    return String(fallbackOutput || "");
  }

  const inferred = inferEvidenceFilesFromCommands(cleanCommands.map((c) => c.command));
  const payload = {
    files: files && files.length > 0 ? files : inferred,
    commandOutputs: cleanCommands,
    fallbackOutput: String(fallbackOutput || "")
  };

  return `${CASE_OUTPUT_V2_PREFIX}${JSON.stringify(payload)}`;
}

export const PREBUILT_CASE_IDS = new Set([
  "case-usb-01",
  "case-ram-02",
  "case-pcap-03",
  "case-green-04",
  "case-phish-05",
  "case-mule-06"
]);

/**
 * Helper to determine whether a case is a legacy pre-built curriculum docket
 */
export function isPrebuiltCase(c) {
  if (!c) return false;
  return Boolean(c.isPrebuilt || c.is_prebuilt || (c.id && PREBUILT_CASE_IDS.has(c.id)));
}

const LOCAL_STORAGE_KEY = "cdi409_forensic_cases";

/**
 * Get custom faculty-authored cases from localStorage (excluding any legacy pre-built cases)
 */
export function getStoredForensicCases() {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((c) => !isPrebuiltCase(c));
        if (cleaned.length !== parsed.length) {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch (err) {
    console.error("Failed to parse stored forensic cases:", err);
  }
  return [];
}

/**
 * Fetch faculty-authored cases from Supabase (excluding pre-built cases), falling back to local cache
 */
export async function fetchForensicCases() {
  const localCases = getStoredForensicCases();

  try {
    const { data, error } = await supabase
      .from("forensic_cases")
      .select("*")
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data)) {
      const formatted = data
        .filter((d) => !isPrebuiltCase(d))
        .map((d) => ({
          id: d.id,
          caseCode: d.case_code || d.caseCode,
          title: d.title,
          unit: d.unit,
          sansRef: d.sans_ref || d.sansRef,
          sansUrl: d.sans_url || d.sansUrl,
          statute: d.statute,
          difficulty: d.difficulty || "Intermediate",
          xpReward: Number(d.xp_reward || d.xpReward || 200),
          badgeName: d.badge_name || d.badgeName,
          scenario: d.scenario,
          tasks: Array.isArray(d.tasks) ? d.tasks : JSON.parse(d.tasks || "[]"),
          hintCommands: Array.isArray(d.hint_commands)
            ? d.hint_commands
            : Array.isArray(d.hintCommands)
            ? d.hintCommands
            : JSON.parse(d.hint_commands || "[]"),
          flagSolution: d.flag_solution || d.flagSolution,
          flagHint: d.flag_hint || d.flagHint,
          simulatedOutput: d.simulated_output || d.simulatedOutput || "",
          isPrebuilt: false
        }));

      const dbIds = new Set(formatted.map((d) => d.id));
      const localCustom = localCases.filter((c) => !dbIds.has(c.id) && !isPrebuiltCase(c));
      const merged = [...formatted, ...localCustom];

      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    }
  } catch (err) {
    console.warn("Supabase forensic_cases query failed, using local cache:", err.message);
  }

  return localCases;
}

/**
 * Save (create or update) a case mission
 */
export async function saveForensicCase(caseData) {
  const currentCases = getStoredForensicCases();
  const id = caseData.id || `case-${Date.now()}`;
  const preparedCase = {
    ...caseData,
    id,
    isPrebuilt: false,
    xpReward: Number(caseData.xpReward || 200),
    tasks: caseData.tasks || [],
    hintCommands: caseData.hintCommands || []
  };

  const existingIndex = currentCases.findIndex((c) => c.id === id);
  let updatedCases = [];
  if (existingIndex >= 0) {
    updatedCases = [...currentCases];
    updatedCases[existingIndex] = preparedCase;
  } else {
    updatedCases = [...currentCases, preparedCase];
  }

  // 1. Save to LocalStorage immediately
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedCases));
    window.dispatchEvent(new CustomEvent("forensic-cases-updated", { detail: updatedCases }));
  }

  // 2. Try persisting to Supabase
  try {
    const dbPayload = {
      id: preparedCase.id,
      case_code: preparedCase.caseCode,
      title: preparedCase.title,
      unit: preparedCase.unit,
      sans_ref: preparedCase.sansRef,
      sans_url: preparedCase.sansUrl,
      statute: preparedCase.statute,
      difficulty: preparedCase.difficulty,
      xp_reward: preparedCase.xpReward,
      badge_name: preparedCase.badgeName,
      scenario: preparedCase.scenario,
      tasks: preparedCase.tasks,
      hint_commands: preparedCase.hintCommands,
      flag_solution: preparedCase.flagSolution,
      flag_hint: preparedCase.flagHint,
      simulated_output: preparedCase.simulatedOutput,
      is_prebuilt: false,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase.from("forensic_cases").upsert([dbPayload]);
    if (error) {
      console.warn("Supabase upsert warning (working in local cache):", error.message);
    }
  } catch (err) {
    console.warn("Supabase network error during case save:", err.message);
  }

  return { success: true, case: preparedCase, cases: updatedCases };
}

/**
 * Delete a case mission
 */
export async function deleteForensicCase(caseId) {
  const currentCases = getStoredForensicCases();
  const updatedCases = currentCases.filter((c) => c.id !== caseId);

  // 1. LocalStorage update
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedCases));
    window.dispatchEvent(new CustomEvent("forensic-cases-updated", { detail: updatedCases }));
  }

  // 2. Supabase deletion
  try {
    const { error } = await supabase.from("forensic_cases").delete().eq("id", caseId);
    if (error) {
      console.warn("Supabase deletion warning:", error.message);
    }
  } catch (err) {
    console.warn("Supabase network error during case delete:", err.message);
  }

  return { success: true, cases: updatedCases };
}

/**
 * Clear local cached case missions
 */
export async function resetForensicCasesToDefault() {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new CustomEvent("forensic-cases-updated", { detail: [] }));
  }
  return [];
}

/**
 * Subscribe to case updates in browser (handles both same-tab and cross-tab storage events)
 */
export function subscribeToForensicCases(callback) {
  if (typeof window === "undefined") return () => {};

  const handler = (e) => {
    const list = Array.isArray(e.detail) ? e.detail.filter((c) => !isPrebuiltCase(c)) : getStoredForensicCases();
    callback(list);
  };

  const storageHandler = (e) => {
    if (e.key === LOCAL_STORAGE_KEY) {
      try {
        const parsed = JSON.parse(e.newValue || "[]");
        if (Array.isArray(parsed)) {
          callback(parsed.filter((c) => !isPrebuiltCase(c)));
        } else {
          callback(getStoredForensicCases());
        }
      } catch (err) {
        callback(getStoredForensicCases());
      }
    }
  };

  window.addEventListener("forensic-cases-updated", handler);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener("forensic-cases-updated", handler);
    window.removeEventListener("storage", storageHandler);
  };
}
