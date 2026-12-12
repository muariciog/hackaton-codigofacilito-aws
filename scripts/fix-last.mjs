import fs from 'fs';
import path from 'path';

const filePath = path.resolve('public/questions.js');
let content = fs.readFileSync(filePath, 'utf-8');

const match = content.match(/export const QUESTIONS = ({[\s\S]*?^});/m);
if (!match) {
  console.error('Could not find QUESTIONS object');
  process.exit(1);
}

let questionsObj = eval('(' + match[1] + ')');

// Fix the last one - geography medium
const arr = questionsObj.geography.medium;
const item = arr.find(q => q.q.includes('punto más bajo'));
if (item) {
  item.a = 'Mar Muerto';
  console.log('Fixed geography medium answer');
}

// Verify all
function normalize(s) {
  return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

let errors = 0;
for (const [cat, diffs] of Object.entries(questionsObj)) {
  for (const [diff, arr] of Object.entries(diffs)) {
    for (const item of arr) {
      const hasValid = item.options.some(opt => normalize(opt) === normalize(item.a));
      if (!hasValid) {
        console.log('STILL BROKEN:', cat, diff, item.q);
        console.log('  Answer:', item.a);
        console.log('  Options:', item.options);
        errors++;
      }
    }
  }
}

if (errors === 0) {
  console.log('All answers now match options! ✓');
}

// Save
const newQuestionsStr = JSON.stringify(questionsObj, null, 2)
  .replace(/"q":/g, 'q:')
  .replace(/"a":/g, 'a:')
  .replace(/"options":/g, 'options:')
  .replace(/"(\w+)":/g, '$1:');

const newContent = content.replace(
  /export const QUESTIONS = {[\s\S]*?^};/m,
  `export const QUESTIONS = ${newQuestionsStr};`
);

fs.writeFileSync(filePath, newContent);
console.log('Saved');