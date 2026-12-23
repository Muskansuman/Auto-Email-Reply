import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {runInbox} from './dist/engine.mjs';
const input = process.argv[2] ?? 'dist/sample.json';
const output = process.argv[3] ?? 'outputs/review.json';
try {
  const result = runInbox(JSON.parse(await readFile(input,'utf8')));
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify(result,null,2)+'\n');
  console.log(`Processed ${result.total} messages (historical replay; no send).`);
  for (const [key,count] of Object.entries(result.counts)) console.log(`${key.padEnd(16)} ${count}`);
  console.log(`Wrote ${output}`);
} catch (err) {console.error('Failed closed:',err.message);process.exitCode=1;}
