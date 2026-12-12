import fs from 'fs';
import path from 'path';

const filePath = path.resolve('public/questions.js');
let content = fs.readFileSync(filePath, 'utf-8');

// Extract the QUESTIONS object using regex
const match = content.match(/export const QUESTIONS = ({[\s\S]*?^});/m);
if (!match) {
  console.error('Could not find QUESTIONS object');
  process.exit(1);
}

let questionsObj = eval('(' + match[1] + ')');

// Fix each category to have exactly 20 per difficulty
const categories = ['aws', 'history', 'science', 'geography', 'general'];
const difficulties = ['easy', 'medium', 'hard'];

for (const cat of categories) {
  for (const diff of difficulties) {
    const arr = questionsObj[cat][diff];
    if (arr.length > 20) {
      // Trim to 20
      questionsObj[cat][diff] = arr.slice(0, 20);
      console.log(`Trimmed ${cat}.${diff} from ${arr.length} to 20`);
    } else if (arr.length < 20) {
      console.log(`WARNING: ${cat}.${diff} has only ${arr.length} questions (need 20)`);
    }
  }
}

// Reconstruct the file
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
console.log('Fixed questions.js');