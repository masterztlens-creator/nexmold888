import fs from "node:fs";
import path from "node:path";

// 严格限定的本体词典
const MATERIALS = [
  "ABS", "PC", "PP", "PA66", "POM", 
  "PEEK", "PET", "PBT", "TPU", "TPE", "LSR"
];

const PROCESSES = [
  "scientific-injection-molding", "two-shot overmolding", "insert molding", 
  "micro-injection molding", "gas-assisted molding", "conformal cooling", "ultrasonic welding"
];

const DEFECTS = [
  "sink mark", "warpage", "flash", "short shot", "weld line", 
  "wall thickness control", "draft angle optimization"
];

// 一个简单的伪随机函数，确保每次跑生成的结果是一致的（避免 git diff 乱跳）
function seededRandom(seed: number, max: number) {
  const x = Math.sin(seed++) * 10000;
  return Math.floor((x - Math.floor(x)) * max);
}

function rewriteData() {
  const dataPath = path.resolve(process.cwd(), 'src/data/industryData.json');
  
  if (!fs.existsSync(dataPath)) {
    console.error("❌ 找不到 src/data/industryData.json");
    return;
  }

  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const data = JSON.parse(rawData);
  const map = data.industryKnowledgeMap || data;

  let count = 0;
  let seed = 42; // 固定种子

  for (const indSlug in map) {
    const industry = map[indSlug];
    
    // 改写 Default Payload
    if (industry.defaultPayload) {
      const mat = MATERIALS[seededRandom(seed++, MATERIALS.length)];
      const proc = PROCESSES[seededRandom(seed++, PROCESSES.length)];
      const def = DEFECTS[seededRandom(seed++, DEFECTS.length)];
      industry.defaultPayload.pain = `Requires injection molding of ${mat}. Key process utilizes ${proc}. Critical DFM focus on uniform wall thickness to mitigate ${def}.`;
    }

    // 改写所有 Subsystems
    if (industry.subsystems) {
      for (const subSlug in industry.subsystems) {
        const sub = industry.subsystems[subSlug];
        const mat = MATERIALS[seededRandom(seed++, MATERIALS.length)];
        const proc = PROCESSES[seededRandom(seed++, PROCESSES.length)];
        const def = DEFECTS[seededRandom(seed++, DEFECTS.length)];
        
        // 植入硬核工程需求
        sub.pain = `Requires injection molding of ${mat}. Key process utilizes ${proc}. Critical DFM focus on mitigating ${def} and optimizing tool design.`;
        count++;
      }
    }
  }

  // 写回文件
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`✅ 成功为 ${count} 家大厂注入了硬核本体工程词汇！`);
}

rewriteData();