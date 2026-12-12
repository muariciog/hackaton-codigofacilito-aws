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

// Add missing questions to reach 20 per difficulty

// Science medium - need 1 more
questionsObj.science.medium.push(
  { q: '¿Qué planeta tiene la mayor gravedad superficial?', a: 'Júpiter', options: ['Júpiter', 'Saturno', 'Neptuno', 'Tierra'] }
);

// Science hard - need 1 more
questionsObj.science.hard.push(
  { q: '¿Qué constante física relaciona la energía de un fotón con su frecuencia?', a: 'Constante de Planck (h)', options: ['Constante de Planck', 'Constante de Boltzmann', 'Constante de Avogadro', 'Constante de Rydberg'] }
);

// Geography medium - need 1 more
questionsObj.geography.medium.push(
  { q: '¿Cuál es la capital de Noruega?', a: 'Oslo', options: ['Oslo', 'Estocolmo', 'Copenhague', 'Helsinki'] }
);

// Geography hard - need 1 more
questionsObj.geography.hard.push(
  { q: '¿Qué país tiene la costa más larga del mundo?', a: 'Canadá', options: ['Canadá', 'Indonesia', 'Rusia', 'Noruega'] }
);

// General medium - need 1 more
questionsObj.general.medium.push(
  { q: '¿Qué elemento químico tiene el símbolo Fe?', a: 'Hierro', options: ['Hierro', 'Plata', 'Oro', 'Cobre'] }
);

// Verify all are now 20
for (const cat of ['aws', 'history', 'science', 'geography', 'general']) {
  for (const diff of ['easy', 'medium', 'hard']) {
    const len = questionsObj[cat][diff].length;
    if (len !== 20) {
      console.log(`STILL MISMATCH: ${cat}.${diff} = ${len}`);
    }
  }
}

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
console.log('Added missing questions and saved');