/**
 * NEXMOLD V6.2 Runtime Profiler
 * Usage: npx tsx src/scripts/v6_2_profiler.ts ./src/data/industryData.json
 * The profiler refuses to invent industry data.
 */
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { knowledgeArticles } from "../data/knowledge";
import { buildPageRegistry, type IndustryKnowledgeMap, type FinalPageRecord } from "../data/pageRegistry";

function loadIndustryData(filePath: string): IndustryKnowledgeMap {
  const absolute = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(absolute)) throw new Error(`Industry data not found: ${absolute}`);
  const raw = JSON.parse(fs.readFileSync(absolute, "utf8")) as unknown;
  const map = (raw && typeof raw === "object" && "industryKnowledgeMap" in raw)
    ? (raw as { industryKnowledgeMap: IndustryKnowledgeMap }).industryKnowledgeMap
    : raw as IndustryKnowledgeMap;
  if (!map || typeof map !== "object" || Array.isArray(map)) throw new Error("industryData.json must be an object or { industryKnowledgeMap: object }");
  return map;
}

function pct(n: number, d: number): string { return d ? `${((n / d) * 100).toFixed(1)}%` : "0.0%"; }
function histogram(pages: readonly FinalPageRecord[]): string {
  const bins = [0, 55, 70, 82, 92, 101];
  return bins.slice(0, -1).map((min, i) => {
    const max = bins[i + 1] - 1;
    const count = pages.filter((p) => p.score.total >= min && p.score.total <= max).length;
    return `  ${String(min).padStart(3)}-${String(max).padEnd(3)} : ${count}`;
  }).join("\n");
}

function writeReport(registry: ReturnType<typeof buildPageRegistry>, elapsedMs: number, outputPath: string): void {
  const { stats, pages } = registry;
  const lines: string[] = [];
  lines.push("NEXMOLD V6.2 MATRIX HEALTH & PROFILING REPORT");
  lines.push("=".repeat(78));
  lines.push(`Generated: ${registry.generatedAt}`);
  lines.push(`Pipeline time: ${elapsedMs.toFixed(2)} ms`);
  lines.push("");
  lines.push("DATASET");
  lines.push(`  Knowledge articles: ${stats.articleCount}`);
  lines.push(`  Candidates:          ${stats.candidates}`);
  lines.push("");
  lines.push("RESOLUTION");
  lines.push(`  Resolved:   ${stats.resolved} (${pct(stats.resolved, stats.candidates)})`);
  lines.push(`  Ambiguous:  ${stats.ambiguous} (${pct(stats.ambiguous, stats.candidates)})`);
  lines.push(`  Unresolved: ${stats.unresolved} (${pct(stats.unresolved, stats.candidates)})`);
  lines.push("");
  lines.push("DECISIONS");
  lines.push(`  Tier A: ${stats.tierA}`);
  lines.push(`  Tier B: ${stats.tierB}`);
  lines.push(`  Tier C: ${stats.tierC}`);
  lines.push(`  Noindex: ${stats.noindex}`);
  lines.push(`  Merged: ${stats.merged}`);
  lines.push(`  Rejected: ${stats.rejected}`);
  lines.push(`  Indexable: ${stats.indexable}`);
  lines.push(`  Generated: ${stats.generated}`);
  lines.push("");
  lines.push("SCORE DISTRIBUTION");
  lines.push(histogram(pages));
  lines.push("");
  lines.push(`Orphan articles: ${stats.orphanArticles} / ${stats.articleCount}`);
  lines.push("");
  lines.push("TOP REJECTION / MERGE SIGNALS");
  const reasons = new Map<string, number>();
  for (const p of pages) for (const r of p.reasonCodes) reasons.set(r, (reasons.get(r) ?? 0) + 1);
  for (const [reason, count] of [...reasons.entries()].sort((a, b) => b[1] - a[1])) lines.push(`  ${reason}: ${count}`);
  lines.push("");
  lines.push("PAGE REGISTRY");
  lines.push("URL\tSCORE\tTIER\tACTION\tCANONICAL\tPRIMARY ENTITY");
  for (const p of [...pages].sort((a, b) => b.score.total - a.score.total || a.url.localeCompare(b.url))) {
    lines.push(`${p.url}\t${p.score.total}\t${p.tier}\t${p.action}\t${p.canonical ?? ""}\t${p.resolved.primaryEntity?.id ?? ""}`);
  }
  fs.writeFileSync(outputPath, lines.join("\n") + "\n", "utf8");
}

function main(): void {
  const input = process.argv[2] ?? "src/data/industryData.json";
  const output = process.argv[3] ?? "v6.2-page-registry-profiling.txt";
  console.log("🚀 NEXMOLD V6.2 profiler");
  console.log(`   Industry data: ${input}`);
  console.log(`   Knowledge articles: ${knowledgeArticles.length}`);
  const start = performance.now();
  const registry = buildPageRegistry(loadIndustryData(input));
  const elapsed = performance.now() - start;
  writeReport(registry, elapsed, path.resolve(process.cwd(), output));
  console.log(`✅ Completed in ${elapsed.toFixed(2)} ms`);
  console.log(`   Candidates: ${registry.stats.candidates}`);
  console.log(`   Resolved: ${registry.stats.resolved}`);
  console.log(`   Ambiguous: ${registry.stats.ambiguous}`);
  console.log(`   Unresolved: ${registry.stats.unresolved}`);
  console.log(`   Tier A/B/C: ${registry.stats.tierA}/${registry.stats.tierB}/${registry.stats.tierC}`);
  console.log(`   Indexable: ${registry.stats.indexable}`);
  console.log(`   Merged: ${registry.stats.merged}`);
  console.log(`   Rejected: ${registry.stats.rejected}`);
  console.log(`   Orphan articles: ${registry.stats.orphanArticles}`);
  console.log(`📄 Report: ${path.resolve(process.cwd(), output)}`);
}

main();
