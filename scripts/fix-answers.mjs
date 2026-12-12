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

// Fix answers to exactly match one of the options (case/accents insensitive but must match normalized)
const fixes = {
  // aws hard
  'aws': {
    'hard': {
      '¿Qué servicio de AWS implementa el patrón "Circuit Breaker"?': 'App Mesh / X-Ray / Step Functions',
      '¿Qué algoritmo usa KMS para claves simétricas por defecto?': 'AES-256',
      '¿Qué tipo de registro DNS NO soporta Route 53 nativamente?': 'Soporta todos los tipos estándar',
      '¿Qué característica de S3 replica objetos automáticamente entre buckets cross-account?': 'S3 Replication',
      '¿Cuál es el throughput base por partición en DynamoDB (WCU/RCU)?': '1,000 WCU / 3,000 RCU',
      '¿Qué servicio permite ejecutar código en respuesta a eventos de S3?': 'Lambda',
    }
  },
  // history medium
  'history': {
    'medium': {
      '¿Qué revolución ocurrió en Francia en 1848?': 'Revolución de 1848',
      '¿Qué país fue el primero en otorgar el voto femenino a nivel nacional?': 'Nueva Zelanda',
      '¿Qué tratado estableció la línea divisoria entre España y Portugal en el Nuevo Mundo?': 'Tratado de Tordesillas',
      '¿Cuál fue la primera constitución escrita del mundo aún vigente?': 'Constitución de EE.UU.',
    },
    'hard': {
      '¿Qué batalla marcó el fin de las Cruzadas en Tierra Santa?': 'Caída de Acre',
      '¿Qué tratado puso fin a la Guerra de los Treinta Años?': 'Paz de Westfalia',
      '¿En qué año se inventó la imprenta de tipos móviles en Europa?': 'c. 1440',
    }
  },
  // science easy
  'science': {
    'easy': {
      '¿Qué gas llena la mayor parte de la atmósfera terrestre?': 'Nitrógeno',
    },
    'medium': {
      '¿Qué planeta tiene el día más largo (rotación más lenta)?': 'Venus',
      '¿Cuál es la constante de Avogadro aproximada?': '6,022 × 10²³',
      '¿Qué gas es responsable del efecto invernadero principal?': 'Dióxido de carbono',
      '¿Qué tipo de célula NO tiene núcleo definido?': 'Procariota',
    },
    'hard': {
      '¿Qué elemento tiene el punto de fusión más alto?': 'Tungsteno',
      '¿Qué tipo de supernova deja una estrella de neutrones?': 'Supernova Tipo II',
      '¿Qué fenómeno demuestra la dualidad onda-partícula de la luz?': 'Doble rendija',
      '¿Qué elemento es el más electronegativo?': 'Flúor',
      '¿Qué ecuación de Schrödinger describe sistemas cuánticos no relativistas?': 'Dependiente del tiempo',
      '¿Qué nombre recibe la fusión de hidrógeno en helio en el Sol?': 'Ciclo pp',
      '¿Qué constante física relaciona la energía de un fotón con su frecuencia?': 'Constante de Planck',
    }
  },
  // geography
  'geography': {
    'easy': {
      '¿Cuál es el río más largo del mundo?': 'Nilo',
      '¿Qué país tiene más islas?': 'Suecia',
    },
    'medium': {
      '¿Cuál es el punto más low de la Tierra (tierra firme)?': 'Mar Muerto',
      '¿Qué río forma la frontera entre EE.UU. y México?': 'Río Grande',
    },
    'hard': {
      '¿Cuál es la capital de Kazajistán?': 'Astaná',
      '¿En qué país está el Monte Vinson (pico más alto de la Antártida)?': 'Antártida (ningún país)',
      '¿Qué país tiene más husos horarios (incluyendo territorios)?': 'Francia',
      '¿Cuál es el fiordo más largo del mundo?': 'Scoresby Sund',
      '¿Qué lago es el más profundo del mundo?': 'Lago Baikal',
      '¿En qué país está la cordillera del Atlas?': 'Marruecos/Argelia/Túnez',
      '¿Qué país es el menos densamente poblado?': 'Mongolia',
    }
  },
  // general
  'general': {
    'easy': {
      '¿Cuántos continentes hay en la Tierra?': '6',
    },
    'medium': {
      '¿Cuál es el elemento más abundante en la corteza terrestre?': 'Oxígeno',
    }
  }
};

function normalize(s) {
  return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

let fixedCount = 0;
for (const [cat, diffs] of Object.entries(fixes)) {
  for (const [diff, qFixes] of Object.entries(diffs)) {
    for (const [questionText, correctAnswer] of Object.entries(qFixes)) {
      const arr = questionsObj[cat][diff];
      const item = arr.find(q => normalize(q.q) === normalize(questionText));
      if (item) {
        item.a = correctAnswer;
        fixedCount++;
      } else {
        console.log('NOT FOUND:', cat, diff, questionText);
      }
    }
  }
}

console.log(`Fixed ${fixedCount} answers`);

// Verify all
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
console.log('Saved fixed questions.js');