/**
 * Banco de preguntas por categoría y dificultad (120 preguntas por categoría = 600 total)
 * Categorías: aws, history, science, geography, general
 * Dificultades: easy, medium, hard (40 preguntas por dificultad por categoría)
 */
import { EXTRA_QUESTIONS } from './questions-extra.js';

export const QUESTIONS = {
  aws: {
    easy: [
      {
        q: "¿Qué significa AWS?",
        a: "Amazon Web Services",
        options: [
          "Amazon Web Services",
          "Advanced Web Systems",
          "Automated Workflow Service",
          "Application Web Server"
        ]
      },
      {
        q: "¿Cuál es el servicio de computación principal de AWS?",
        a: "EC2",
        options: [
          "EC2",
          "S3",
          "Lambda",
          "RDS"
        ]
      },
      {
        q: "¿Qué servicio de AWS se usa para almacenamiento de objetos?",
        a: "S3",
        options: [
          "S3",
          "EBS",
          "EFS",
          "Glacier"
        ]
      },
      {
        q: "¿Qué significa S3?",
        a: "Simple Storage Service",
        options: [
          "Simple Storage Service",
          "Scalable Storage System",
          "Secure Storage Service",
          "Standard Storage Solution"
        ]
      },
      {
        q: "¿Qué servicio permite ejecutar código sin administrar servidores?",
        a: "Lambda",
        options: [
          "Lambda",
          "EC2",
          "ECS",
          "Beanstalk"
        ]
      },
      {
        q: "¿Cuál es la base de datos relacional gestionada de AWS?",
        a: "RDS",
        options: [
          "RDS",
          "DynamoDB",
          "Redshift",
          "ElastiCache"
        ]
      },
      {
        q: "¿Qué servicio de AWS es un CDN global?",
        a: "CloudFront",
        options: [
          "CloudFront",
          "Route 53",
          "API Gateway",
          "Global Accelerator"
        ]
      },
      {
        q: "¿Qué servicio gestiona DNS en AWS?",
        a: "Route 53",
        options: [
          "Route 53",
          "CloudMap",
          "Direct Connect",
          "VPN"
        ]
      },
      {
        q: "¿Qué servicio de AWS permite colas de mensajes?",
        a: "SQS",
        options: [
          "SQS",
          "SNS",
          "EventBridge",
          "Kinesis"
        ]
      },
      {
        q: "¿Qué servicio de AWS es para temas de pub/sub?",
        a: "SNS",
        options: [
          "SNS",
          "SQS",
          "SES",
          "SMS"
        ]
      },
      {
        q: "¿Cuál es el servicio de contenedores gestionado de AWS?",
        a: "ECS",
        options: [
          "ECS",
          "EKS",
          "Fargate",
          "Todos los anteriores"
        ]
      },
      {
        q: "¿Qué significa IAM en AWS?",
        a: "Identity and Access Management",
        options: [
          "Identity and Access Management",
          "Internet Access Module",
          "Instance Administration Manager",
          "Infrastructure Automation Manager"
        ]
      },
      {
        q: "¿Qué servicio de AWS se usa para correo electrónico transaccional?",
        a: "SES",
        options: [
          "SES",
          "SNS",
          "SQS",
          "WorkMail"
        ]
      },
      {
        q: "¿Qué servicio permite crear APIs REST en AWS?",
        a: "API Gateway",
        options: [
          "API Gateway",
          "AppSync",
          "CloudFront",
          "ALB"
        ]
      },
      {
        q: "¿Cuál es la moneda de facturación de AWS?",
        a: "USD",
        options: [
          "USD",
          "EUR",
          "GBP",
          "Variable por región"
        ]
      },
      {
        q: "¿Qué servicio de AWS monitoriza métricas y logs?",
        a: "CloudWatch",
        options: [
          "CloudWatch",
          "CloudTrail",
          "Config",
          "X-Ray"
        ]
      },
      {
        q: "¿Qué servicio registra la actividad de la API de AWS?",
        a: "CloudTrail",
        options: [
          "CloudTrail",
          "CloudWatch",
          "Config",
          "GuardDuty"
        ]
      },
      {
        q: "¿Qué servicio evalúa la conformidad de recursos AWS?",
        a: "Config",
        options: [
          "Config",
          "CloudTrail",
          "CloudWatch",
          "Security Hub"
        ]
      },
      {
        q: "¿Qué servicio de AWS proporciona una red privada virtual?",
        a: "VPC",
        options: [
          "VPC",
          "Direct Connect",
          "VPN",
          "Transit Gateway"
        ]
      },
      {
        q: "¿Qué servicio gestiona certificados SSL/TLS gratuitos en AWS?",
        a: "ACM",
        options: [
          "ACM",
          "KMS",
          "Secrets Manager",
          "IAM"
        ]
      }
    ],
    medium: [
      {
        q: "¿Qué tipo de instancias EC2 son ideales para cargas de trabajo con uso intensivo de CPU?",
        a: "Compute Optimized (C5, C6g)",
        options: [
          "Compute Optimized (C5, C6g)",
          "Memory Optimized (R5, R6g)",
          "Storage Optimized (I3, I3en)",
          "General Purpose (T3, T4g)"
        ]
      },
      {
        q: "¿Qué clase de almacenamiento S3 es la más barata para archivo a largo plazo?",
        a: "S3 Glacier Deep Archive",
        options: [
          "S3 Glacier Deep Archive",
          "S3 Standard-IA",
          "S3 Intelligent-Tiering",
          "S3 One Zone-IA"
        ]
      },
      {
        q: "¿Qué servicio permite orquestar contenedores con Kubernetes en AWS?",
        a: "EKS",
        options: [
          "EKS",
          "ECS",
          "Fargate",
          "App Runner"
        ]
      },
      {
        q: "¿Qué motor de base de datos NO es compatible con Aurora?",
        a: "MongoDB",
        options: [
          "MySQL",
          "PostgreSQL",
          "MongoDB",
          "Compatible con ambos MySQL y PostgreSQL"
        ]
      },
      {
        q: "¿Cuál es el tamaño máximo de un objeto individual en S3 (single PUT)?",
        a: "5 GB",
        options: [
          "5 GB",
          "5 TB",
          "100 GB",
          "Ilimitado"
        ]
      },
      {
        q: "¿Qué servicio permite ejecutar contenedores sin administrar servidores ni clústeres?",
        a: "Fargate",
        options: [
          "Fargate",
          "ECS",
          "EKS",
          "Lambda"
        ]
      },
      {
        q: "¿Qué algoritmo de enrutamiento de Route 53 enruta al endpoint con menor latencia?",
        a: "Latency-based routing",
        options: [
          "Latency-based routing",
          "Geolocation routing",
          "Weighted routing",
          "Failover routing"
        ]
      },
      {
        q: "¿Cuál es el tiempo de retención máximo de un mensaje en SQS?",
        a: "14 días",
        options: [
          "14 días",
          "7 días",
          "30 días",
          "24 horas"
        ]
      },
      {
        q: "¿Qué servicio de AWS permite flujos de trabajo de datos ETL visuales?",
        a: "Glue",
        options: [
          "Glue",
          "Data Pipeline",
          "EMR",
          "Batch"
        ]
      },
      {
        q: "¿Qué servicio proporciona caché en memoria compatible con Redis?",
        a: "ElastiCache",
        options: [
          "ElastiCache",
          "DAX",
          "CloudFront",
          "S3 Transfer Acceleration"
        ]
      },
      {
        q: "¿Qué modelo de precios de EC2 ofrece hasta 90% de descuento vs On-Demand?",
        a: "Spot Instances",
        options: [
          "Spot Instances",
          "Reserved Instances",
          "Savings Plans",
          "Dedicated Hosts"
        ]
      },
      {
        q: "¿Qué servicio de AWS permite análisis de Big Data con SQL interactivo?",
        a: "Athena",
        options: [
          "Athena",
          "Redshift",
          "EMR",
          "Kinesis Analytics"
        ]
      },
      {
        q: "¿Cuál es la diferencia principal entre SQS y SNS?",
        a: "SQS es cola (pull), SNS es pub/sub (push)",
        options: [
          "SQS es cola (pull), SNS es pub/sub (push)",
          "SQS es más rápido",
          "SNS almacena mensajes indefinidamente",
          "SQS solo funciona con Lambda"
        ]
      },
      {
        q: "¿Qué servicio permite implementar tolerancia a fallos multi-AZ automática para RDS?",
        a: "Multi-AZ deployment",
        options: [
          "Multi-AZ deployment",
          "Read Replicas",
          "Global Database",
          "Proxy"
        ]
      },
      {
        q: "¿Qué servicio de AWS se usa para transferir petabytes de datos offline?",
        a: "Snowball / Snowmobile",
        options: [
          "Snowball / Snowmobile",
          "DataSync",
          "Direct Connect",
          "S3 Transfer Acceleration"
        ]
      },
      {
        q: "¿Qué servicio gestiona secretos y rotación automática de credenciales?",
        a: "Secrets Manager",
        options: [
          "Secrets Manager",
          "Parameter Store",
          "KMS",
          "IAM"
        ]
      },
      {
        q: "¿Qué servicio permite crear entornos de desarrollo preconfigurados en la nube?",
        a: "Cloud9",
        options: [
          "Cloud9",
          "CodeBuild",
          "CodeCommit",
          "CodePipeline"
        ]
      },
      {
        q: "¿Qué servicio de AWS proporciona firewall de aplicaciones web (WAF)?",
        a: "WAF",
        options: [
          "WAF",
          "Shield",
          "GuardDuty",
          "Inspector"
        ]
      },
      {
        q: "¿Qué significa \"Durabilidad del 99.999999999% (11 nueves)\" en S3?",
        a: "Probabilidad de pérdida de un objeto en un año",
        options: [
          "Probabilidad de pérdida de un objeto en un año",
          "Disponibilidad del servicio",
          "Tiempo de respuesta",
          "Velocidad de transferencia"
        ]
      },
      {
        q: "¿Qué servicio permite desplegar aplicaciones web estáticas con CI/CD integrado?",
        a: "Amplify Hosting",
        options: [
          "Amplify Hosting",
          "S3 Static Website",
          "CloudFront + S3",
          "Elastic Beanstalk"
        ]
      }
    ],
    hard: [
      {
        q: "¿Qué tipo de encriptación usa S3 SSE-S3?",
        a: "AES-256",
        options: [
          "AES-256",
          "RSA-2048",
          "ChaCha20",
          "DES"
        ]
      },
      {
        q: "¿Cuál es el límite suave (soft limit) de instancias EC2 On-Demand por región para cuentas nuevas?",
        a: "Actualmente se mide en vCPUs (ej. 32 vCPUs para On-Demand estándar)",
        options: [
          "Actualmente se mide en vCPUs (ej. 32 vCPUs para On-Demand estándar)",
          "20 instancias",
          "100 instancias",
          "Sin límite"
        ]
      },
      {
        q: "¿Qué protocolo usa ALB para health checks por defecto?",
        a: "HTTP",
        options: [
          "HTTP",
          "HTTPS",
          "TCP",
          "gRPC"
        ]
      },
      {
        q: "¿Qué característica de S3 permite recuperar versiones anteriores de un objeto?",
        a: "Versioning",
        options: [
          "Versioning",
          "Lifecycle",
          "Replication",
          "MFA Delete"
        ]
      },
      {
        q: "¿Qué servicio permite análisis de consultas lentas en RDS?",
        a: "Performance Insights",
        options: [
          "Performance Insights",
          "Enhanced Monitoring",
          "CloudWatch Logs",
          "Todos los anteriores"
        ]
      },
      {
        q: "¿Cuál es el máximo de funciones Lambda concurrentes por cuenta por región (soft limit)?",
        a: "1,000",
        options: [
          "1,000",
          "10,000",
          "100",
          "Ilimitado"
        ]
      },
      {
        q: "¿Qué servicio de AWS implementa el patrón \"Circuit Breaker\"?",
        a: "App Mesh / X-Ray / Step Functions",
        options: [
          "App Mesh / X-Ray / Step Functions",
          "API Gateway",
          "ALB",
          "CloudWatch"
        ]
      },
      {
        q: "¿Qué significa \"Eventual Consistency\" en DynamoDB?",
        a: "Lecturas pueden no reflejar escrituras recientes (típicamente < 1 seg)",
        options: [
          "Lecturas pueden no reflejar escrituras recientes (típicamente < 1 seg)",
          "Datos perdidos eventualmente",
          "Consistencia fuerte siempre",
          "Solo para tablas globales"
        ]
      },
      {
        q: "¿Qué algoritmo usa KMS para claves simétricas por defecto?",
        a: "AES-256",
        options: [
          "AES-256",
          "RSA-3072",
          "ECC_NIST_P256",
          "ChaCha20-Poly1305"
        ]
      },
      {
        q: "¿Cuál es el tamaño máximo de payload en API Gateway REST?",
        a: "10 MB",
        options: [
          "10 MB",
          "6 MB",
          "100 MB",
          "1 MB"
        ]
      },
      {
        q: "¿Qué servicio permite crear una réplica de lectura cross-region en RDS?",
        a: "Cross-Region Read Replicas",
        options: [
          "Cross-Region Read Replicas",
          "Global Database",
          "Multi-AZ",
          "Snapshot Copy"
        ]
      },
      {
        q: "¿Qué significa \"Cold Start\" en Lambda?",
        a: "Latencia de inicialización del entorno de ejecución",
        options: [
          "Latencia de inicialización del entorno de ejecución",
          "Error de función",
          "Apagado por inactividad",
          "Límite de memoria excedido"
        ]
      },
      {
        q: "¿Qué tipo de registro DNS NO soporta Route 53 nativamente?",
        a: "Soporta todos los tipos estándar",
        options: [
          "Soporta todos los tipos estándar",
          "MX",
          "SRV",
          "CAA"
        ]
      },
      {
        q: "¿Cuál es el tamaño máximo de un item en DynamoDB?",
        a: "400 KB",
        options: [
          "400 KB",
          "1 MB",
          "4 MB",
          "10 MB"
        ]
      },
      {
        q: "¿Qué servicio permite aislar cargas de trabajo a nivel de hardware dedicado?",
        a: "Dedicated Hosts / Dedicated Instances",
        options: [
          "Dedicated Hosts / Dedicated Instances",
          "Placement Groups",
          "Resource Groups",
          "Capacity Reservations"
        ]
      },
      {
        q: "¿Qué característica de S3 replica objetos automáticamente entre buckets cross-account?",
        a: "S3 Replication",
        options: [
          "S3 Replication",
          "S3 Batch Operations",
          "DataSync",
          "Transfer Acceleration"
        ]
      },
      {
        q: "¿Qué servicio de AWS implementa \"Infrastructure as Code\" nativamente?",
        a: "CloudFormation",
        options: [
          "CloudFormation",
          "CDK",
          "SAM",
          "Todos los anteriores"
        ]
      },
      {
        q: "¿Cuál es el throughput base por partición en DynamoDB (WCU/RCU)?",
        a: "1,000 WCU / 3,000 RCU",
        options: [
          "1,000 WCU / 3,000 RCU",
          "100 WCU / 300 RCU",
          "10,000 WCU / 30,000 RCU",
          "Ilimitado"
        ]
      },
      {
        q: "¿Qué servicio permite ejecutar código en respuesta a eventos de S3?",
        a: "Lambda",
        options: [
          "Lambda",
          "SQS",
          "SNS",
          "Batch"
        ]
      },
      {
        q: "¿Qué significa \"Shared Responsibility Model\" en AWS?",
        a: "AWS responsable de la seguridad DE la nube; cliente responsable de la seguridad EN la nube",
        options: [
          "AWS responsable de la seguridad DE la nube; cliente responsable de la seguridad EN la nube",
          "AWS responsable de todo",
          "Cliente responsable de todo",
          "Compartido 50/50 en todo"
        ]
      }
    ]
  },
  history: {
    easy: [
      {
        q: "¿En qué año llegó Cristóbal Colón a América?",
        a: "1492",
        options: [
          "1492",
          "1488",
          "1502",
          "1519"
        ]
      },
      {
        q: "¿Quién fue el primer presidente de Estados Unidos?",
        a: "George Washington",
        options: [
          "George Washington",
          "Thomas Jefferson",
          "John Adams",
          "Benjamin Franklin"
        ]
      },
      {
        q: "¿En qué año terminó la Segunda Guerra Mundial?",
        a: "1945",
        options: [
          "1945",
          "1944",
          "1946",
          "1939"
        ]
      },
      {
        q: "¿Qué civilización construyó las pirámides de Egipto?",
        a: "Antiguo Egipto",
        options: [
          "Antiguo Egipto",
          "Maya",
          "Azteca",
          "Inca"
        ]
      },
      {
        q: "¿Quién pintó la Mona Lisa?",
        a: "Leonardo da Vinci",
        options: [
          "Leonardo da Vinci",
          "Miguel Ángel",
          "Rafael",
          "Donatello"
        ]
      },
      {
        q: "¿En qué año cayó el Muro de Berlín?",
        a: "1989",
        options: [
          "1989",
          "1985",
          "1991",
          "1979"
        ]
      },
      {
        q: "¿Cuál fue la primera mujer en ganar un Premio Nobel?",
        a: "Marie Curie",
        options: [
          "Marie Curie",
          "Bertha von Suttner",
          "Selma Lagerlöf",
          "Grazia Deledda"
        ]
      },
      {
        q: "¿Qué imperio gobernó gran parte de Europa en la Edad Media?",
        a: "Sacro Imperio Romano",
        options: [
          "Sacro Imperio Romano",
          "Imperio Romano",
          "Imperio Bizantino",
          "Imperio Carolingio"
        ]
      },
      {
        q: "¿En qué año comenzó la Revolución Francesa?",
        a: "1789",
        options: [
          "1789",
          "1776",
          "1799",
          "1815"
        ]
      },
      {
        q: "¿Quién escribió \"Don Quijote de la Mancha\"?",
        a: "Miguel de Cervantes",
        options: [
          "Miguel de Cervantes",
          "Lope de Vega",
          "Francisco de Quevedo",
          "Calderón de la Barca"
        ]
      },
      {
        q: "¿Qué guerra se libró entre 1914 y 1918?",
        a: "Primera Guerra Mundial",
        options: [
          "Primera Guerra Mundial",
          "Segunda Guerra Mundial",
          "Guerra Fría",
          "Guerra de los Treinta Años"
        ]
      },
      {
        q: "¿En qué ciudad se firmó la Declaración de Independencia de EE.UU.?",
        a: "Filadelfia",
        options: [
          "Filadelfia",
          "Boston",
          "Nueva York",
          "Washington D.C."
        ]
      },
      {
        q: "¿Qué civilización mesoamericana desarrolló un sistema de escritura jeroglífica?",
        a: "Maya",
        options: [
          "Maya",
          "Azteca",
          "Olmeca",
          "Inca"
        ]
      },
      {
        q: "¿Quién fue el emperador romano que legalizó el cristianismo?",
        a: "Constantino I",
        options: [
          "Constantino I",
          "Augusto",
          "Nerón",
          "Teodosio I"
        ]
      },
      {
        q: "¿En qué año llegó el hombre a la Luna?",
        a: "1969",
        options: [
          "1969",
          "1965",
          "1971",
          "1959"
        ]
      },
      {
        q: "¿Qué pandemia asoló Europa en el siglo XIV?",
        a: "Peste Negra",
        options: [
          "Peste Negra",
          "Gripe Española",
          "Cólera",
          "Viruela"
        ]
      },
      {
        q: "¿Quién descubrió la penicilina?",
        a: "Alexander Fleming",
        options: [
          "Alexander Fleming",
          "Louis Pasteur",
          "Marie Curie",
          "Edward Jenner"
        ]
      },
      {
        q: "¿En qué país se originó la Revolución Industrial?",
        a: "Reino Unido",
        options: [
          "Reino Unido",
          "Francia",
          "Alemania",
          "Estados Unidos"
        ]
      },
      {
        q: "¿Qué tratado puso fin a la Primera Guerra Mundial?",
        a: "Tratado de Versalles",
        options: [
          "Tratado de Versalles",
          "Tratado de Tordesillas",
          "Paz de Westfalia",
          "Tratado de Utrecht"
        ]
      },
      {
        q: "¿Cuál era la capital del Imperio Bizantino?",
        a: "Constantinopla",
        options: [
          "Constantinopla",
          "Roma",
          "Atenas",
          "Alejandría"
        ]
      }
    ],
    medium: [
      {
        q: "¿En qué batalla נפoleón fue derrotado definitivamente?",
        a: "Batalla de Waterloo",
        options: [
          "Batalla de Waterloo",
          "Batalla de Austerlitz",
          "Batalla de Leipzig",
          "Batalla de Borodinó"
        ]
      },
      {
        q: "¿Qué dinastía gobernó China durante la construcción de la Gran Muralla mayoritaria?",
        a: "Dinastía Ming",
        options: [
          "Dinastía Ming",
          "Dinastía Qin",
          "Dinastía Han",
          "Dinastía Tang"
        ]
      },
      {
        q: "¿Quién fue el líder de la independencia de la India?",
        a: "Mahatma Gandhi",
        options: [
          "Mahatma Gandhi",
          "Jawaharlal Nehru",
          "Subhas Chandra Bose",
          "B. R. Ambedkar"
        ]
      },
      {
        q: "¿En qué año se produjo la Revolución Rusa?",
        a: "1917",
        options: [
          "1917",
          "1905",
          "1922",
          "1914"
        ]
      },
      {
        q: "¿Qué ciudad fue la capital del Imperio Azteca?",
        a: "Tenochtitlán",
        options: [
          "Tenochtitlán",
          "Teotihuacán",
          "Tula",
          "Cholula"
        ]
      },
      {
        q: "¿Quién escribió \"La Divina Comedia\"?",
        a: "Dante Alighieri",
        options: [
          "Dante Alighieri",
          "Petrarca",
          "Boccaccio",
          "Maquiavelo"
        ]
      },
      {
        q: "¿Qué conferencia dividió África entre potencias europeas en 1884-85?",
        a: "Conferencia de Berlín",
        options: [
          "Conferencia de Berlín",
          "Congreso de Viena",
          "Tratado de Versalles",
          "Conferencia de Yalta"
        ]
      },
      {
        q: "¿En qué año cayó Constantinopla ante los otomanos?",
        a: "1453",
        options: [
          "1453",
          "1204",
          "1492",
          "1517"
        ]
      },
      {
        q: "¿Qué científico formuló la teoría heliocéntrica?",
        a: "Nicolás Copérnico",
        options: [
          "Nicolás Copérnico",
          "Galileo Galilei",
          "Johannes Kepler",
          "Tycho Brahe"
        ]
      },
      {
        q: "¿Qué imperio construyó Machu Picchu?",
        a: "Inca",
        options: [
          "Inca",
          "Maya",
          "Azteca",
          "Chibcha"
        ]
      },
      {
        q: "¿Quién fue el primer emperador de China unificada?",
        a: "Qin Shi Huang",
        options: [
          "Qin Shi Huang",
          "Liu Bang",
          "Wu de Han",
          "Tang Taizong"
        ]
      },
      {
        q: "¿En qué año se descubrió América por los vikingos (Leif Erikson)?",
        a: "hacia el 1000 d.C.",
        options: [
          "hacia el 1000 d.C.",
          "1492",
          "1200",
          "985"
        ]
      },
      {
        q: "¿Qué revolución ocurrió en Francia en 1848?",
        a: "Revolución de 1848",
        options: [
          "Revolución de 1848",
          "Comuna de París",
          "Revolución Francesa",
          "Golpe de Estado de Napoleón III"
        ]
      },
      {
        q: "¿Quién pintó \"La noche estrellada\"?",
        a: "Vincent van Gogh",
        options: [
          "Vincent van Gogh",
          "Claude Monet",
          "Pablo Picasso",
          "Salvador Dalí"
        ]
      },
      {
        q: "¿Qué país fue el primero en otorgar el voto femenino a nivel nacional?",
        a: "Nueva Zelanda",
        options: [
          "Nueva Zelanda",
          "Finlandia",
          "Estados Unidos",
          "Reino Unido"
        ]
      },
      {
        q: "¿Qué tratado estableció la línea divisoria entre España y Portugal en el Nuevo Mundo?",
        a: "Tratado de Tordesillas",
        options: [
          "Tratado de Tordesillas",
          "Tratado de Zaragoza",
          "Tratado de Utrecht",
          "Tratado de París"
        ]
      },
      {
        q: "¿En qué año se fundó la Organización de las Naciones Unidas?",
        a: "1945",
        options: [
          "1945",
          "1919",
          "1948",
          "1951"
        ]
      },
      {
        q: "¿Quién escribió \"1984\"?",
        a: "George Orwell",
        options: [
          "George Orwell",
          "Aldous Huxley",
          "Ray Bradbury",
          "H. G. Wells"
        ]
      },
      {
        q: "¿Qué batalla naval de 1571 enfrentó a la Liga Santa contra los otomanos?",
        a: "Batalla de Lepanto",
        options: [
          "Batalla de Lepanto",
          "Batalla de Trafalgar",
          "Batalla de Salamina",
          "Batalla de Actium"
        ]
      },
      {
        q: "¿Cuál fue la primera constitución escrita del mundo aún vigente?",
        a: "Constitución de EE.UU.",
        options: [
          "Constitución de EE.UU.",
          "Magna Carta",
          "Constitución de Francia",
          "Constitución de Polonia"
        ]
      }
    ],
    hard: [
      {
        q: "¿Quién fue el último zar de Rusia?",
        a: "Nicolás II",
        options: [
          "Nicolás II",
          "Alejandro III",
          "Pedro el Grande",
          "Iván el Terrible"
        ]
      },
      {
        q: "¿En qué año se firmó la Carta Magna?",
        a: "1215",
        options: [
          "1215",
          "1066",
          "1315",
          "1115"
        ]
      },
      {
        q: "¿Qué filósofo escribió \"El Príncipe\"?",
        a: "Nicolás Maquiavelo",
        options: [
          "Nicolás Maquiavelo",
          "Thomas Hobbes",
          "John Locke",
          "Jean-Jacques Rousseau"
        ]
      },
      {
        q: "¿Cuál fue la capital del Imperio Carolingio?",
        a: "Aquisgrán",
        options: [
          "Aquisgrán",
          "Roma",
          "París",
          "Viena"
        ]
      },
      {
        q: "¿Qué batalla marcó el fin de las Cruzadas en Tierra Santa?",
        a: "Caída de Acre",
        options: [
          "Caída de Acre",
          "Batalla de Hattin",
          "Sitio de Jerusalén",
          "Tercera Cruzada"
        ]
      },
      {
        q: "¿Quién fue el primer shogun del shogunato Tokugawa?",
        a: "Tokugawa Ieyasu",
        options: [
          "Tokugawa Ieyasu",
          "Toyotomi Hideyoshi",
          "Oda Nobunaga",
          "Minamoto no Yoritomo"
        ]
      },
      {
        q: "¿En qué año ocurrió la Batalla de las Termópilas?",
        a: "480 a.C.",
        options: [
          "480 a.C.",
          "490 a.C.",
          "470 a.C.",
          "330 a.C."
        ]
      },
      {
        q: "¿Qué científico descubrió la ley de la gravitación universal?",
        a: "Isaac Newton",
        options: [
          "Isaac Newton",
          "Albert Einstein",
          "Galileo Galilei",
          "Johannes Kepler"
        ]
      },
      {
        q: "¿Qué documento declaró la independencia de las 13 colonias americanas?",
        a: "Declaración de Independencia",
        options: [
          "Declaración de Independencia",
          "Constitución",
          "Bill of Rights",
          "Artículos de Confederación"
        ]
      },
      {
        q: "¿Qué imperio tuvo su capital en Cusco?",
        a: "Imperio Inca",
        options: [
          "Imperio Inca",
          "Imperio Azteca",
          "Imperio Maya",
          "Imperio Chibcha"
        ]
      },
      {
        q: "¿Quién escribió \"Crimen y castigo\"?",
        a: "Fiódor Dostoyevski",
        options: [
          "Fiódor Dostoyevski",
          "León Tolstói",
          "Antón Chéjov",
          "Nikolái Gógol"
        ]
      },
      {
        q: "¿En qué año comenzó la Guerra de los Cien Años?",
        a: "1337",
        options: [
          "1337",
          "1347",
          "1327",
          "1357"
        ]
      },
      {
        q: "¿Qué civilización creó el código de Hammurabi?",
        a: "Babilónica",
        options: [
          "Babilónica",
          "Asiria",
          "Sumeria",
          "Persa"
        ]
      },
      {
        q: "¿Quién fue el primer hombre en el espacio?",
        a: "Yuri Gagarin",
        options: [
          "Yuri Gagarin",
          "Neil Armstrong",
          "John Glenn",
          "Alexei Leonov"
        ]
      },
      {
        q: "¿Qué tratado puso fin a la Guerra de los Treinta Años?",
        a: "Paz de Westfalia",
        options: [
          "Paz de Westfalia",
          "Tratado de Versalles",
          "Congreso de Viena",
          "Tratado de Utrecht"
        ]
      },
      {
        q: "¿Cuál era el nombre original de Estambul?",
        a: "Bizancio / Constantinopla",
        options: [
          "Bizancio / Constantinopla",
          "Esmirna",
          "Ankara",
          "Trebisonda"
        ]
      },
      {
        q: "¿En qué año se inventó la imprenta de tipos móviles en Europa?",
        a: "c. 1440",
        options: [
          "c. 1440",
          "1453",
          "1492",
          "1517"
        ]
      },
      {
        q: "¿Qué rey inglés firmó la Carta Magna?",
        a: "Juan sin Tierra",
        options: [
          "Juan sin Tierra",
          "Enrique VIII",
          "Ricardo Corazón de León",
          "Guillermo el Conquistador"
        ]
      },
      {
        q: "¿En qué año se produjo la caída del Imperio Romano de Occidente?",
        a: "476 d.C.",
        options: [
          "476 d.C.",
          "410 d.C.",
          "1453 d.C.",
          "330 d.C."
        ]
      },
      {
        q: "¿Qué movimiento artístico surgió en Italia en el siglo XIV?",
        a: "Renacimiento",
        options: [
          "Renacimiento",
          "Barroco",
          "Romanticismo",
          "Impresionismo"
        ]
      }
    ]
  },
  science: {
    easy: [
      {
        q: "¿Cuál es la fórmula química del agua?",
        a: "H2O",
        options: [
          "H2O",
          "CO2",
          "O2",
          "NaCl"
        ]
      },
      {
        q: "¿Qué planeta es conocido como el planeta rojo?",
        a: "Marte",
        options: [
          "Marte",
          "Venus",
          "Júpiter",
          "Saturno"
        ]
      },
      {
        q: "¿Cuántos huesos tiene un adulto humano?",
        a: "206",
        options: [
          "206",
          "196",
          "216",
          "256"
        ]
      },
      {
        q: "¿Qué gas respiramos principalmente?",
        a: "Oxígeno",
        options: [
          "Oxígeno",
          "Nitrógeno",
          "Dióxido de carbono",
          "Helio"
        ]
      },
      {
        q: "¿Cuál es el órgano más grande del cuerpo humano?",
        a: "Piel",
        options: [
          "Piel",
          "Hígado",
          "Cerebro",
          "Intestino"
        ]
      },
      {
        q: "¿Qué parte de la célula contiene el ADN?",
        a: "Núcleo",
        options: [
          "Núcleo",
          "Mitocondria",
          "Ribosoma",
          "Citoplasma"
        ]
      },
      {
        q: "¿Cuántos planetas tiene el sistema solar?",
        a: "8",
        options: [
          "8",
          "9",
          "7",
          "10"
        ]
      },
      {
        q: "¿Qué elemento químico tiene símbolo O?",
        a: "Oxígeno",
        options: [
          "Oxígeno",
          "Oro",
          "Osmio",
          "Ozono"
        ]
      },
      {
        q: "¿Qué fuerza mantiene a los planetas en órbita alrededor del Sol?",
        a: "Gravedad",
        options: [
          "Gravedad",
          "Magnetismo",
          "Fuerza nuclear fuerte",
          "Fuerza nuclear débil"
        ]
      },
      {
        q: "¿Cuál es el metal líquido a temperatura ambiente?",
        a: "Mercurio",
        options: [
          "Mercurio",
          "Galio",
          "Cesio",
          "Sodio"
        ]
      },
      {
        q: "¿Qué vitamina produce el cuerpo con la luz solar?",
        a: "Vitamina D",
        options: [
          "Vitamina D",
          "Vitamina C",
          "Vitamina A",
          "Vitamina B12"
        ]
      },
      {
        q: "¿Cuántos elementos hay en la tabla periódica (confirmados)?",
        a: "118",
        options: [
          "118",
          "112",
          "108",
          "92"
        ]
      },
      {
        q: "¿Qué tipo de sangre es el donante universal?",
        a: "O negativo",
        options: [
          "O negativo",
          "O positivo",
          "AB negativo",
          "AB positivo"
        ]
      },
      {
        q: "¿Cuál es la velocidad de la luz aprox.?",
        a: "300.000 km/s",
        options: [
          "300.000 km/s",
          "150.000 km/s",
          "1.000.000 km/s",
          "30.000 km/s"
        ]
      },
      {
        q: "¿Qué planeta tiene anillos prominentes?",
        a: "Saturno",
        options: [
          "Saturno",
          "Júpiter",
          "Urano",
          "Neptuno"
        ]
      },
      {
        q: "¿Qué gas llena la mayor parte de la atmósfera terrestre?",
        a: "Nitrógeno",
        options: [
          "Nitrógeno",
          "Oxígeno",
          "Argón",
          "Dióxido de carbono"
        ]
      },
      {
        q: "¿Qué célula transporta oxígeno en la sangre?",
        a: "Glóbulo rojo",
        options: [
          "Glóbulo rojo",
          "Glóbulo blanco",
          "Plaqueta",
          "Plasma"
        ]
      },
      {
        q: "¿Qué significa ADN?",
        a: "Ácido desoxirribonucleico",
        options: [
          "Ácido desoxirribonucleico",
          "Ácido desoxirribonucléico",
          "Adenina desoxirribosa",
          "Ácido dinucleico"
        ]
      },
      {
        q: "¿Cuál es el pH neutro?",
        a: "7",
        options: [
          "7",
          "0",
          "14",
          "5"
        ]
      },
      {
        q: "¿Qué estrella es la más cercana a la Tierra?",
        a: "El Sol",
        options: [
          "El Sol",
          "Próxima Centauri",
          "Sirio",
          "Alpha Centauri"
        ]
      }
    ],
    medium: [
      {
        q: "¿Cuál es la partícula subatómica con carga negativa?",
        a: "Electrón",
        options: [
          "Electrón",
          "Protón",
          "Neutrón",
          "Positrón"
        ]
      },
      {
        q: "¿Qué ley establece que la energía no se crea ni se destruye?",
        a: "Ley de conservación de la energía",
        options: [
          "Ley de conservación de la energía",
          "Primera ley de la termodinámica",
          "Segunda ley de la termodinámica",
          "Ley de Newton"
        ]
      },
      {
        q: "¿Qué órgano produce insulina?",
        a: "Páncreas",
        options: [
          "Páncreas",
          "Hígado",
          "Riñón",
          "Bazo"
        ]
      },
      {
        q: "¿Cuál es la unidad de medida de la fuerza en el SI?",
        a: "Newton",
        options: [
          "Newton",
          "Julio",
          "Vatio",
          "Pascal"
        ]
      },
      {
        q: "¿Qué tipo de enlace une los aminoácidos en las proteínas?",
        a: "Enlace peptídico",
        options: [
          "Enlace peptídico",
          "Enlace iónico",
          "Enlace covalente simple",
          "Enlace de hidrógeno"
        ]
      },
      {
        q: "¿Cuál es el elemento más abundante en el universo?",
        a: "Hidrógeno",
        options: [
          "Hidrógeno",
          "Helio",
          "Oxígeno",
          "Carbono"
        ]
      },
      {
        q: "¿Qué científico propuso el modelo atómico con electrones en órbitas?",
        a: "Niels Bohr",
        options: [
          "Niels Bohr",
          "Ernest Rutherford",
          "J.J. Thomson",
          "John Dalton"
        ]
      },
      {
        q: "¿Cuál es el punto de ebullición del agua a nivel del mar?",
        a: "100 °C",
        options: [
          "100 °C",
          "90 °C",
          "110 °C",
          "80 °C"
        ]
      },
      {
        q: "¿Qué enfermedad erradicó la vacuna de la viruela?",
        a: "Viruela",
        options: [
          "Viruela",
          "Polio",
          "Sarampión",
          "Paperas"
        ]
      },
      {
        q: "¿Qué planeta tiene el día más largo (rotación más lenta)?",
        a: "Venus",
        options: [
          "Venus",
          "Mercurio",
          "Marte",
          "Júpiter"
        ]
      },
      {
        q: "¿Qué tipo de radiación electromagnética tiene mayor energía?",
        a: "Rayos gamma",
        options: [
          "Rayos gamma",
          "Rayos X",
          "Ultravioleta",
          "Luz visible"
        ]
      },
      {
        q: "¿Cuál es la constante de Avogadro aproximada?",
        a: "6,022 × 10²³",
        options: [
          "6,022 × 10²³",
          "3,14 × 10²³",
          "9,81 × 10²³",
          "1,602 × 10²³"
        ]
      },
      {
        q: "¿Qué gas es responsable del efecto invernadero principal?",
        a: "Dióxido de carbono",
        options: [
          "Dióxido de carbono",
          "Metano",
          "Vapor de agua",
          "Óxido nitroso"
        ]
      },
      {
        q: "¿Qué partícula media la fuerza electromagnética?",
        a: "Fotón",
        options: [
          "Fotón",
          "Gluón",
          "Bosón W",
          "Neutrino"
        ]
      },
      {
        q: "¿Cuál es el número atómico del Carbono?",
        a: "6",
        options: [
          "6",
          "12",
          "14",
          "4"
        ]
      },
      {
        q: "¿Qué ley de Newton establece \"acción-reacción\"?",
        a: "Tercera ley",
        options: [
          "Tercera ley",
          "Primera ley",
          "Segunda ley",
          "Ley de gravitación universal"
        ]
      },
      {
        q: "¿Qué vitamina es esencial para la coagulación sanguínea?",
        a: "Vitamina K",
        options: [
          "Vitamina K",
          "Vitamina C",
          "Vitamina D",
          "Vitamina B12"
        ]
      },
      {
        q: "¿Cuál es el órgano que filtra la sangre para producir orina?",
        a: "Riñón",
        options: [
          "Riñón",
          "Hígado",
          "Bazo",
          "Páncreas"
        ]
      },
      {
        q: "¿Qué tipo de célula NO tiene núcleo definido?",
        a: "Procariota",
        options: [
          "Procariota",
          "Eucariota",
          "Animal",
          "Vegetal"
        ]
      },
      {
        q: "¿Qué planeta tiene la mayor gravedad superficial?",
        a: "Júpiter",
        options: [
          "Júpiter",
          "Saturno",
          "Neptuno",
          "Tierra"
        ]
      }
    ],
    hard: [
      {
        q: "¿Qué principio establece que no se pueden conocer simultáneamente posición y momentum exactos?",
        a: "Principio de incertidumbre de Heisenberg",
        options: [
          "Principio de incertidumbre de Heisenberg",
          "Principio de exclusión de Pauli",
          "Principio de correspondencia de Bohr",
          "Principio de relatividad de Einstein"
        ]
      },
      {
        q: "¿Cuál es la energía de enlace por nucleón del hierro-56 (aprox.)?",
        a: "8,8 MeV",
        options: [
          "8,8 MeV",
          "7,5 MeV",
          "9,2 MeV",
          "6,1 MeV"
        ]
      },
      {
        q: "¿Qué ecuación describe la relatividad especial masa-energía?",
        a: "E = mc²",
        options: [
          "E = mc²",
          "F = ma",
          "E = hν",
          "PV = nRT"
        ]
      },
      {
        q: "¿Qué partícula fue predicha por el Modelo Estándar y descubierta en 2012 en el LHC?",
        a: "Bosón de Higgs",
        options: [
          "Bosón de Higgs",
          "Quark top",
          "Neutrino tau",
          "Bosón W"
        ]
      },
      {
        q: "¿Cuál es la temperatura del cero absoluto en Celsius?",
        a: "-273,15 °C",
        options: [
          "-273,15 °C",
          "-273,00 °C",
          "-273,50 °C",
          "-272,15 °C"
        ]
      },
      {
        q: "¿Qué elemento tiene el punto de fusión más alto?",
        a: "Tungsteno",
        options: [
          "Tungsteno",
          "Carbono (diamante)",
          "Renio",
          "Tantalio"
        ]
      },
      {
        q: "¿Qué tipo de supernova deja una estrella de neutrones?",
        a: "Supernova Tipo II",
        options: [
          "Supernova Tipo II",
          "Supernova Tipo Ia",
          "Supernova Tipo Ib",
          "Nova"
        ]
      },
      {
        q: "¿Cuál es la constante de Planck (h) en J·s?",
        a: "6,626 × 10⁻³⁴",
        options: [
          "6,626 × 10⁻³⁴",
          "6,626 × 10⁻³⁰",
          "6,626 × 10⁻²⁷",
          "1,602 × 10⁻¹⁹"
        ]
      },
      {
        q: "¿Qué ley de la termodinámica define la entropía?",
        a: "Segunda ley",
        options: [
          "Segunda ley",
          "Primera ley",
          "Tercera ley",
          "Ley cero"
        ]
      },
      {
        q: "¿Qué científico descubrió la radiactividad?",
        a: "Henri Becquerel",
        options: [
          "Henri Becquerel",
          "Marie Curie",
          "Ernest Rutherford",
          "Wilhelm Röntgen"
        ]
      },
      {
        q: "¿Cuál es la carga del quark up?",
        a: "+2/3 e",
        options: [
          "+2/3 e",
          "-1/3 e",
          "+1 e",
          "-1 e"
        ]
      },
      {
        q: "¿Qué fenómeno demuestra la dualidad onda-partícula de la luz?",
        a: "Doble rendija",
        options: [
          "Doble rendija",
          "Efecto fotoeléctrico",
          "Efecto Compton",
          "Difracción de rayos X"
        ]
      },
      {
        q: "¿Qué elemento es el más electronegativo?",
        a: "Flúor",
        options: [
          "Flúor",
          "Oxígeno",
          "Cloro",
          "Nitrógeno"
        ]
      },
      {
        q: "¿Cuál es la vida media del carbono-14?",
        a: "5730 años",
        options: [
          "5730 años",
          "5568 años",
          "5700 años",
          "5730 días"
        ]
      },
      {
        q: "¿Qué ecuación de Schrödinger describe sistemas cuánticos no relativistas?",
        a: "Dependiente del tiempo",
        options: [
          "Dependiente del tiempo",
          "Independiente del tiempo",
          "Ecuación de Dirac",
          "Ecuación de Klein-Gordon"
        ]
      },
      {
        q: "¿Cuántos quarks constituyen un barión?",
        a: "3",
        options: [
          "3",
          "2",
          "4",
          "1"
        ]
      },
      {
        q: "¿Qué ley relaciona presión y volumen de un gas ideal a temperatura constante?",
        a: "Ley de Boyle-Mariotte",
        options: [
          "Ley de Boyle-Mariotte",
          "Ley de Charles",
          "Ley de Gay-Lussac",
          "Ley de Avogadro"
        ]
      },
      {
        q: "¿Qué partícula es su propia antipartícula?",
        a: "Fotón",
        options: [
          "Fotón",
          "Electrón",
          "Protón",
          "Neutrón"
        ]
      },
      {
        q: "¿Qué nombre recibe la fusión de hidrógeno en helio en el Sol?",
        a: "Ciclo pp",
        options: [
          "Ciclo pp",
          "Ciclo CNO",
          "Fusión de triple alfa",
          "Fisión nuclear"
        ]
      },
      {
        q: "¿Qué constante física relaciona la energía de un fotón con su frecuencia?",
        a: "Constante de Planck",
        options: [
          "Constante de Planck",
          "Constante de Boltzmann",
          "Constante de Avogadro",
          "Constante de Rydberg"
        ]
      }
    ]
  },
  geography: {
    easy: [
      {
        q: "¿Cuál es la capital de Francia?",
        a: "París",
        options: [
          "París",
          "Lyon",
          "Marsella",
          "Niza"
        ]
      },
      {
        q: "¿Cuál es el río más largo del mundo?",
        a: "Nilo",
        options: [
          "Nilo",
          "Amazonas",
          "Misisipi",
          "Yangtsé"
        ]
      },
      {
        q: "¿En qué continente está Egipto?",
        a: "África",
        options: [
          "África",
          "Asia",
          "Europa",
          "América"
        ]
      },
      {
        q: "¿Cuál es el país más grande del mundo?",
        a: "Rusia",
        options: [
          "Rusia",
          "Canadá",
          "China",
          "Estados Unidos"
        ]
      },
      {
        q: "¿Cuál es el océano más grande?",
        a: "Pacífico",
        options: [
          "Pacífico",
          "Atlántico",
          "Índico",
          "Ártico"
        ]
      },
      {
        q: "¿Cuál es la capital de Japón?",
        a: "Tokio",
        options: [
          "Tokio",
          "Kioto",
          "Osaka",
          "Sapporo"
        ]
      },
      {
        q: "¿Qué país tiene forma de bota?",
        a: "Italia",
        options: [
          "Italia",
          "España",
          "Portugal",
          "Grecia"
        ]
      },
      {
        q: "¿Cuál es la capital de Australia?",
        a: "Canberra",
        options: [
          "Canberra",
          "Sídney",
          "Melbourne",
          "Perth"
        ]
      },
      {
        q: "¿En qué país está el Monte Everest?",
        a: "Nepal / China",
        options: [
          "Nepal / China",
          "India",
          "Bután",
          "Pakistán"
        ]
      },
      {
        q: "¿Cuál es el desierto más grande del mundo (frío)?",
        a: "Antártida",
        options: [
          "Antártida",
          "Sahara",
          "Ártico",
          "Gobi"
        ]
      },
      {
        q: "¿Cuál es la capital de Brasil?",
        a: "Brasilia",
        options: [
          "Brasilia",
          "Río de Janeiro",
          "São Paulo",
          "Salvador"
        ]
      },
      {
        q: "¿Qué río pasa por París?",
        a: "Sena",
        options: [
          "Sena",
          "Loira",
          "Ródano",
          "Garona"
        ]
      },
      {
        q: "¿Cuál es la capital de Canadá?",
        a: "Ottawa",
        options: [
          "Ottawa",
          "Toronto",
          "Vancouver",
          "Montreal"
        ]
      },
      {
        q: "¿En qué continente está Madagascar?",
        a: "África",
        options: [
          "África",
          "Asia",
          "Oceanía",
          "América"
        ]
      },
      {
        q: "¿Cuál es la capital de Argentina?",
        a: "Buenos Aires",
        options: [
          "Buenos Aires",
          "Córdoba",
          "Rosario",
          "Mendoza"
        ]
      },
      {
        q: "¿Qué país tiene más islas?",
        a: "Suecia",
        options: [
          "Suecia",
          "Indonesia",
          "Filipinas",
          "Canadá"
        ]
      },
      {
        q: "¿Cuál es el lago más grande de agua dulce por superficie?",
        a: "Lago Superior",
        options: [
          "Lago Superior",
          "Mar Caspio",
          "Lago Victoria",
          "Lago Hurón"
        ]
      },
      {
        q: "¿En qué país está la Torre Eiffel?",
        a: "Francia",
        options: [
          "Francia",
          "Italia",
          "Bélgica",
          "Suiza"
        ]
      },
      {
        q: "¿Cuál es la capital de México?",
        a: "Ciudad de México",
        options: [
          "Ciudad de México",
          "Guadalajara",
          "Monterrey",
          "Puebla"
        ]
      },
      {
        q: "¿Qué cordillera separa España de Francia?",
        a: "Pirineos",
        options: [
          "Pirineos",
          "Alpes",
          "Cordillera Cantábrica",
          "Sierra Nevada"
        ]
      }
    ],
    medium: [
      {
        q: "¿Cuál es la capital de Turquía?",
        a: "Ankara",
        options: [
          "Ankara",
          "Estambul",
          "Esmirna",
          "Bursa"
        ]
      },
      {
        q: "¿Qué río desemboca en el Mar Negro?",
        a: "Danubio",
        options: [
          "Danubio",
          "Rin",
          "Dniéper",
          "Volga"
        ]
      },
      {
        q: "¿En qué país está Petra?",
        a: "Jordania",
        options: [
          "Jordania",
          "Egipto",
          "Israel",
          "Siria"
        ]
      },
      {
        q: "¿Cuál es la capital de Sudáfrica (ejecutiva)?",
        a: "Pretoria",
        options: [
          "Pretoria",
          "Ciudad del Cabo",
          "Bloemfontein",
          "Johannesburgo"
        ]
      },
      {
        q: "¿Qué país NO tiene costa en el Mediterráneo?",
        a: "Portugal",
        options: [
          "Portugal",
          "España",
          "Francia",
          "Italia"
        ]
      },
      {
        q: "¿Cuál es el archipiélago más grande del mundo?",
        a: "Indonesia",
        options: [
          "Indonesia",
          "Filipinas",
          "Japón",
          "Maldivas"
        ]
      },
      {
        q: "¿Qué cordillera tiene el Aconcagua?",
        a: "Los Andes",
        options: [
          "Los Andes",
          "Rocosas",
          "Himalaya",
          "Alpes"
        ]
      },
      {
        q: "¿En qué país está el lago Baikal?",
        a: "Rusia",
        options: [
          "Rusia",
          "Mongolia",
          "China",
          "Kazajistán"
        ]
      },
      {
        q: "¿Cuál es la capital de Marruecos?",
        a: "Rabat",
        options: [
          "Rabat",
          "Casablanca",
          "Marrakech",
          "Tánger"
        ]
      },
      {
        q: "¿Qué estrecho separa Europa de África?",
        a: "Estrecho de Gibraltar",
        options: [
          "Estrecho de Gibraltar",
          "Estrecho de Bósforo",
          "Estrecho de Dardanelos",
          "Canal de Suez"
        ]
      },
      {
        q: "¿En qué país está Angkor Wat?",
        a: "Camboya",
        options: [
          "Camboya",
          "Tailandia",
          "Vietnam",
          "Laos"
        ]
      },
      {
        q: "¿Cuál es el punto más bajo de la Tierra (tierra firme)?",
        a: "Mar Muerto",
        options: [
          "Mar Muerto",
          "Valle de la Muerte",
          "Depresión de Qattara",
          "Lago Assal"
        ]
      },
      {
        q: "¿Cuál es la capital de Nueva Zelanda?",
        a: "Wellington",
        options: [
          "Wellington",
          "Auckland",
          "Christchurch",
          "Queenstown"
        ]
      },
      {
        q: "¿Qué río forma la frontera entre EE.UU. y México?",
        a: "Río Grande",
        options: [
          "Río Grande",
          "Colorado",
          "Misisipi",
          "Columbia"
        ]
      },
      {
        q: "¿En qué país está el Kilimanjaro?",
        a: "Tanzania",
        options: [
          "Tanzania",
          "Kenia",
          "Uganda",
          "Etiopía"
        ]
      },
      {
        q: "¿Cuál es la capital de Corea del Sur?",
        a: "Seúl",
        options: [
          "Seúl",
          "Busan",
          "Incheon",
          "Daegu"
        ]
      },
      {
        q: "¿Qué mar está al este de la península arábiga?",
        a: "Golfo Pérsico",
        options: [
          "Golfo Pérsico",
          "Mar Rojo",
          "Mar Arábigo",
          "Mar Caspio"
        ]
      },
      {
        q: "¿En qué país está Tombuctú?",
        a: "Malí",
        options: [
          "Malí",
          "Níger",
          "Mauritania",
          "Senegal"
        ]
      },
      {
        q: "¿Cuál es la capital de Tailandia?",
        a: "Bangkok",
        options: [
          "Bangkok",
          "Chiang Mai",
          "Phuket",
          "Pattaya"
        ]
      },
      {
        q: "¿Cuál es la capital de Noruega?",
        a: "Oslo",
        options: [
          "Oslo",
          "Estocolmo",
          "Copenhague",
          "Helsinki"
        ]
      }
    ],
    hard: [
      {
        q: "¿Cuál es la capital de Kazajistán?",
        a: "Astaná",
        options: [
          "Astaná",
          "Almatý",
          "Taskent",
          "Biskek"
        ]
      },
      {
        q: "¿Qué país es el único que está en los cuatro hemisferios?",
        a: "Kiribati",
        options: [
          "Kiribati",
          "Ecuador",
          "Indonesia",
          "Colombia"
        ]
      },
      {
        q: "¿Cuál es la capital de Mongolia?",
        a: "Ulán Bator",
        options: [
          "Ulán Bator",
          "Astaná",
          "Taskent",
          "Ulan-Udé"
        ]
      },
      {
        q: "¿Qué río es el más largo de Europa?",
        a: "Volga",
        options: [
          "Volga",
          "Danubio",
          "Rin",
          "Dniéper"
        ]
      },
      {
        q: "¿En qué país está el Salar de Uyuni?",
        a: "Bolivia",
        options: [
          "Bolivia",
          "Chile",
          "Argentina",
          "Perú"
        ]
      },
      {
        q: "¿Cuál es la capital de Sri Lanka (legislativa)?",
        a: "Sri Jayawardenepura Kotte",
        options: [
          "Sri Jayawardenepura Kotte",
          "Colombo",
          "Kandy",
          "Galle"
        ]
      },
      {
        q: "¿En qué país está el desierto de Atacama?",
        a: "Chile",
        options: [
          "Chile",
          "Perú",
          "Bolivia",
          "Argentina"
        ]
      },
      {
        q: "¿En qué país está el Monte Vinson (pico más alto de la Antártida)?",
        a: "Antártida (ningún país)",
        options: [
          "Antártida (ningún país)",
          "Argentina",
          "Chile",
          "Nueva Zelanda"
        ]
      },
      {
        q: "¿Cuál es la capital de Bután?",
        a: "Timbu",
        options: [
          "Timbu",
          "Katmandú",
          "Thimphu",
          "Daca"
        ]
      },
      {
        q: "¿Qué país tiene más husos horarios (incluyendo territorios)?",
        a: "Francia",
        options: [
          "Francia",
          "Rusia",
          "Estados Unidos",
          "Reino Unido"
        ]
      },
      {
        q: "¿Cuál es el fiordo más largo del mundo?",
        a: "Scoresby Sund",
        options: [
          "Scoresby Sund",
          "Sognefjord",
          "Milford Sound",
          "Geirangerfjord"
        ]
      },
      {
        q: "¿En qué país está la ciudad de Samarcanda?",
        a: "Uzbekistán",
        options: [
          "Uzbekistán",
          "Kazajistán",
          "Turkmenistán",
          "Tayikistán"
        ]
      },
      {
        q: "¿Cuál es la capital de Eritrea?",
        a: "Asmara",
        options: [
          "Asmara",
          "Massawa",
          "Keren",
          "Adís Abeba"
        ]
      },
      {
        q: "¿Qué lago es el más profundo del mundo?",
        a: "Lago Baikal",
        options: [
          "Lago Baikal",
          "Lago Tanganica",
          "Mar Caspio",
          "Lago Superior"
        ]
      },
      {
        q: "¿En qué país está la cordillera del Atlas?",
        a: "Marruecos/Argelia/Túnez",
        options: [
          "Marruecos/Argelia/Túnez",
          "España",
          "Turquía",
          "Irán"
        ]
      },
      {
        q: "¿Cuál es la capital de Islandia?",
        a: "Reikiavik",
        options: [
          "Reikiavik",
          "Akureyri",
          "Keflavik",
          "Hafnarfjörður"
        ]
      },
      {
        q: "¿Qué país es el menos densamente poblado?",
        a: "Mongolia",
        options: [
          "Mongolia",
          "Namibia",
          "Australia",
          "Islandia"
        ]
      },
      {
        q: "¿En qué país está la Depresión de Danakil?",
        a: "Etiopía",
        options: [
          "Etiopía",
          "Eritrea",
          "Yibuti",
          "Somalia"
        ]
      },
      {
        q: "¿Cuál es la capital de Surinam?",
        a: "Paramaribo",
        options: [
          "Paramaribo",
          "Georgetown",
          "Cayena",
          "Puerto España"
        ]
      },
      {
        q: "¿Qué país tiene la costa más larga del mundo?",
        a: "Canadá",
        options: [
          "Canadá",
          "Indonesia",
          "Rusia",
          "Noruega"
        ]
      }
    ]
  },
  general: {
    easy: [
      {
        q: "¿Cuántos minutos tiene una hora?",
        a: "60",
        options: [
          "60",
          "50",
          "100",
          "120"
        ]
      },
      {
        q: "¿Cuántos días tiene un año bisiesto?",
        a: "366",
        options: [
          "366",
          "365",
          "364",
          "360"
        ]
      },
      {
        q: "¿Cuántos lados tiene un triángulo?",
        a: "3",
        options: [
          "3",
          "4",
          "5",
          "6"
        ]
      },
      {
        q: "¿Cuántos segundos tiene un minuto?",
        a: "60",
        options: [
          "60",
          "30",
          "90",
          "100"
        ]
      },
      {
        q: "¿Cuántas horas tiene un día?",
        a: "24",
        options: [
          "24",
          "12",
          "36",
          "48"
        ]
      },
      {
        q: "¿Qué animal dice \"miau\"?",
        a: "Gato",
        options: [
          "Gato",
          "Perro",
          "Vaca",
          "Pato"
        ]
      },
      {
        q: "¿Cuál es el color del cielo en un día despejado?",
        a: "Azul",
        options: [
          "Azul",
          "Verde",
          "Rojo",
          "Amarillo"
        ]
      },
      {
        q: "¿Cuántas patas tiene un perro?",
        a: "4",
        options: [
          "4",
          "2",
          "6",
          "8"
        ]
      },
      {
        q: "¿Cuál es la capital de España?",
        a: "Madrid",
        options: [
          "Madrid",
          "Barcelona",
          "Sevilla",
          "Valencia"
        ]
      },
      {
        q: "¿Cuál es el ave no voladora más grande del mundo?",
        a: "El avestruz",
        options: [
          "El avestruz",
          "El emú",
          "El casuario",
          "El pingüino emperador"
        ]
      },
      {
        q: "¿Qué planeta está más cerca del Sol?",
        a: "Mercurio",
        options: [
          "Mercurio",
          "Venus",
          "Tierra",
          "Marte"
        ]
      },
      {
        q: "¿Cuántos continentes hay en la Tierra?",
        a: "6",
        options: [
          "6",
          "5",
          "7",
          "4"
        ]
      },
      {
        q: "¿Qué instrumento mide la temperatura?",
        a: "Termómetro",
        options: [
          "Termómetro",
          "Barómetro",
          "Anemómetro",
          "Higrómetro"
        ]
      },
      {
        q: "¿Cuántos jugadores hay en un equipo de fútbol en el campo?",
        a: "11",
        options: [
          "11",
          "9",
          "10",
          "12"
        ]
      },
      {
        q: "¿De qué color es la esmeralda?",
        a: "Verde",
        options: [
          "Verde",
          "Azul",
          "Rojo",
          "Amarillo"
        ]
      },
      {
        q: "¿Qué deporte se juega en Wimbledon?",
        a: "Tenis",
        options: [
          "Tenis",
          "Golf",
          "Fútbol",
          "Críquet"
        ]
      },
      {
        q: "¿Cuántas cuerdas tiene una guitarra clásica?",
        a: "6",
        options: [
          "6",
          "4",
          "5",
          "8"
        ]
      },
      {
        q: "¿Qué animal produce miel?",
        a: "Abeja",
        options: [
          "Abeja",
          "Avispa",
          "Hormiga",
          "Mariposa"
        ]
      },
      {
        q: "¿Cuál es el mes más corto del año?",
        a: "Febrero",
        options: [
          "Febrero",
          "Abril",
          "Junio",
          "Noviembre"
        ]
      },
      {
        q: "¿Cuántos colores tiene el arcoíris tradicional?",
        a: "7",
        options: [
          "7",
          "5",
          "6",
          "8"
        ]
      }
    ],
    medium: [
      {
        q: "¿Quién escribió \"Cien años de soledad\"?",
        a: "Gabriel García Márquez",
        options: [
          "Gabriel García Márquez",
          "Mario Vargas Llosa",
          "Julio Cortázar",
          "Jorge Luis Borges"
        ]
      },
      {
        q: "¿Cuál es el símbolo químico del oro?",
        a: "Au",
        options: [
          "Au",
          "Ag",
          "Fe",
          "Cu"
        ]
      },
      {
        q: "¿En qué año cayó el Imperio Romano de Occidente?",
        a: "476 d.C.",
        options: [
          "476 d.C.",
          "410 d.C.",
          "1453 d.C.",
          "330 d.C."
        ]
      },
      {
        q: "¿Qué pintor cortó su oreja?",
        a: "Vincent van Gogh",
        options: [
          "Vincent van Gogh",
          "Pablo Picasso",
          "Salvador Dalí",
          "Paul Gauguin"
        ]
      },
      {
        q: "¿Cuál es el elemento más abundante en la corteza terrestre?",
        a: "Oxígeno",
        options: [
          "Oxígeno",
          "Silicio",
          "Aluminio",
          "Hierro"
        ]
      },
      {
        q: "¿Quién compuso la \"Novena Sinfonía\"?",
        a: "Ludwig van Beethoven",
        options: [
          "Ludwig van Beethoven",
          "Wolfgang Amadeus Mozart",
          "Johann Sebastian Bach",
          "Franz Schubert"
        ]
      },
      {
        q: "¿En qué país se originó el tango?",
        a: "Argentina",
        options: [
          "Argentina",
          "Uruguay",
          "España",
          "Brasil"
        ]
      },
      {
        q: "¿Cuál es la capital de Italia?",
        a: "Roma",
        options: [
          "Roma",
          "Milán",
          "Nápoles",
          "Turín"
        ]
      },
      {
        q: "¿Qué significa HTML?",
        a: "HyperText Markup Language",
        options: [
          "HyperText Markup Language",
          "High Tech Modern Language",
          "Hyper Transfer Markup Language",
          "Home Tool Markup Language"
        ]
      },
      {
        q: "¿Cuál es el hueso más largo del cuerpo humano?",
        a: "Fémur",
        options: [
          "Fémur",
          "Tibia",
          "Húmero",
          "Radio"
        ]
      },
      {
        q: "¿Quién escribió \"Hamlet\"?",
        a: "William Shakespeare",
        options: [
          "William Shakespeare",
          "Christopher Marlowe",
          "Ben Jonson",
          "John Milton"
        ]
      },
      {
        q: "¿Cuál es el planeta más grande del sistema solar?",
        a: "Júpiter",
        options: [
          "Júpiter",
          "Saturno",
          "Neptuno",
          "Urano"
        ]
      },
      {
        q: "¿Qué científico formuló la teoría de la relatividad?",
        a: "Albert Einstein",
        options: [
          "Albert Einstein",
          "Isaac Newton",
          "Stephen Hawking",
          "Nikola Tesla"
        ]
      },
      {
        q: "¿Cuántos jugadores de un equipo de baloncesto hay en cancha?",
        a: "5",
        options: [
          "5",
          "6",
          "4",
          "7"
        ]
      },
      {
        q: "¿Cuál es el idioma más hablado del mundo por nativos?",
        a: "Chino mandarín",
        options: [
          "Chino mandarín",
          "Español",
          "Inglés",
          "Hindi"
        ]
      },
      {
        q: "¿Qué instrumento musical tiene 88 teclas?",
        a: "Piano",
        options: [
          "Piano",
          "Órgano",
          "Clavicémbalo",
          "Acordeón"
        ]
      },
      {
        q: "¿Cuál es la moneda de Japón?",
        a: "Yen",
        options: [
          "Yen",
          "Won",
          "Yuan",
          "Dólar"
        ]
      },
      {
        q: "¿Qué gas es el principal componente de la atmósfera terrestre?",
        a: "Nitrógeno",
        options: [
          "Nitrógeno",
          "Oxígeno",
          "Argón",
          "Dióxido de carbono"
        ]
      },
      {
        q: "¿Cuántos lados tiene un hexágono?",
        a: "6",
        options: [
          "6",
          "5",
          "7",
          "8"
        ]
      },
      {
        q: "¿Qué elemento químico tiene el símbolo Fe?",
        a: "Hierro",
        options: [
          "Hierro",
          "Plata",
          "Oro",
          "Cobre"
        ]
      }
    ],
    hard: [
      {
        q: "¿Qué civilización inventó la pólvora?",
        a: "La china",
        options: [
          "La china",
          "La india",
          "La persa",
          "La egipcia"
        ]
      },
      {
        q: "¿Qué elemento químico tiene símbolo Au?",
        a: "Oro",
        options: [
          "Oro",
          "Plata",
          "Aluminio",
          "Argón"
        ]
      },
      {
        q: "¿Qué civilización precolombina construyó Chichén Itzá?",
        a: "Los mayas",
        options: [
          "Los mayas",
          "Los aztecas",
          "Los incas",
          "Los toltecas"
        ]
      },
      {
        q: "¿Qué instrumento mide la presión atmosférica?",
        a: "El barómetro",
        options: [
          "El barómetro",
          "El termómetro",
          "El higrómetro",
          "El anemómetro"
        ]
      },
      {
        q: "¿Cuántos jugadores tiene un equipo de rugby XV?",
        a: "15",
        options: [
          "15",
          "11",
          "13",
          "7"
        ]
      },
      {
        q: "¿Cuál es 2^8?",
        a: "256",
        options: [
          "256",
          "128",
          "512",
          "64"
        ]
      },
      {
        q: "¿Cuál es el país más poblado en 2023?",
        a: "India",
        options: [
          "India",
          "China",
          "Estados Unidos",
          "Indonesia"
        ]
      },
      {
        q: "¿Qué escritor ganó el Nobel en 1982?",
        a: "Gabriel García Márquez",
        options: [
          "Gabriel García Márquez",
          "Pablo Neruda",
          "Octavio Paz",
          "Miguel Ángel Asturias"
        ]
      },
      {
        q: "¿Qué filósofo griego fue condenado a muerte bebiendo cicuta?",
        a: "Sócrates",
        options: [
          "Sócrates",
          "Platón",
          "Aristóteles",
          "Diógenes"
        ]
      },
      {
        q: "¿Cuál es la raíz cuadrada de 144?",
        a: "12",
        options: [
          "12",
          "14",
          "16",
          "10"
        ]
      },
      {
        q: "¿En qué año terminó la Primera Guerra Mundial?",
        a: "1918",
        options: [
          "1918",
          "1917",
          "1919",
          "1914"
        ]
      },
      {
        q: "¿Qué elemento tiene número atómico 79?",
        a: "Oro",
        options: [
          "Oro",
          "Plata",
          "Platino",
          "Mercurio"
        ]
      },
      {
        q: "¿Quién pintó \"La persistencia de la memoria\"?",
        a: "Salvador Dalí",
        options: [
          "Salvador Dalí",
          "René Magritte",
          "Joan Miró",
          "Pablo Picasso"
        ]
      },
      {
        q: "¿Cuál es el valor de Pi redondeado a dos decimales?",
        a: "3,14",
        options: [
          "3,14",
          "3,16",
          "3,12",
          "3,41"
        ]
      },
      {
        q: "¿Qué país tiene mayor número de islas?",
        a: "Suecia",
        options: [
          "Suecia",
          "Indonesia",
          "Filipinas",
          "Canadá"
        ]
      },
      {
        q: "¿Cuál es el símbolo químico del plomo?",
        a: "Pb",
        options: [
          "Pb",
          "Pt",
          "Pd",
          "Po"
        ]
      },
      {
        q: "¿En qué continente está el desierto del Sahara?",
        a: "África",
        options: [
          "África",
          "Asia",
          "América",
          "Oceanía"
        ]
      },
      {
        q: "¿Qué elemento químico tiene como símbolo la letra K?",
        a: "El potasio",
        options: [
          "El potasio",
          "El sodio",
          "El calcio",
          "El kriptón"
        ]
      },
      {
        q: "¿Qué constelación contiene las llamadas 'Tres Marías'?",
        a: "Orión",
        options: [
          "Orión",
          "Casiopea",
          "La Osa Mayor",
          "Escorpio"
        ]
      },
      {
        q: "¿Cuál es el río más largo de Sudamérica?",
        a: "Amazonas",
        options: [
          "Amazonas",
          "Orinoco",
          "Paraná",
          "Magdalena"
        ]
      }
    ]
  }
};

// Merge del banco extra: +20 preguntas por dificultad por categoría.
for (const [cat, diffs] of Object.entries(EXTRA_QUESTIONS)) {
  for (const [diff, list] of Object.entries(diffs)) {
    QUESTIONS[cat][diff].push(...list);
  }
}

/**
 * Selecciona una pregunta aleatoria de la categoría y dificultad dadas.
 * `exclude` (Set de textos `q`) evita repetir preguntas ya hechas en la
 * partida. Si el pool de la dificultad se agota, primero se usan preguntas
 * no repetidas de las OTRAS dificultades de la misma categoría (garantiza
 * hasta 120 preguntas únicas por partida); solo se repite cuando toda la
 * categoría está agotada. Devuelve la pregunta con opciones barajadas.
 */
export function getRandomQuestion(category, difficulty, exclude) {
  const cat = QUESTIONS[category] ?? QUESTIONS.general;
  const full = cat[difficulty] || QUESTIONS.general[difficulty];
  const pool = exclude?.size ? full.filter(item => !exclude.has(item.q)) : full;
  let list = pool;
  if (!list.length && exclude?.size) {
    // Dificultad agotada: cualquier pregunta no repetida de la categoría
    list = Object.values(cat).flat().filter(item => !exclude.has(item.q));
  }
  if (!list.length) list = full;
  const item = list[Math.floor(Math.random() * list.length)];
  const options = [...item.options];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  // Garantiza un orden distinto al del banco en cada generación: si el shuffle
  // coincide con el original (~1/24 con 4 opciones), se rota aleatoriamente.
  if (options.every((opt, i) => opt === item.options[i])) {
    const shift = 1 + Math.floor(Math.random() * (options.length - 1));
    for (let i = 0; i < options.length; i++) options[i] = item.options[(i + shift) % options.length];
  }
  return { ...item, options };
}

function normalize(s) {
  return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function checkAnswer(question, userAnswer) {
  return normalize(question.a) === normalize(userAnswer);
}

/**
 * Selecciona dificultad según puntaje:
 * <= 10: fácil
 * 11..20: mix fácil / media
 * 21..30: media
 * 31..40: mix media / difícil
 * >= 41: difícil
 */
export function getDifficultyForScore(score, rng = Math.random) {
  if (score <= 10) return 'easy';
  if (score <= 20) return rng() < 0.5 ? 'easy' : 'medium';
  if (score <= 30) return 'medium';
  if (score <= 40) return rng() < 0.5 ? 'medium' : 'hard';
  return 'hard';
}

export function getPointsForDifficulty(difficulty) {
  return difficulty === 'hard' ? 5 : difficulty === 'medium' ? 3 : 1;
}

export const CATEGORIES = [
  { id: 'aws', name: 'AWS & Cloud', icon: '☁️' },
  { id: 'history', name: 'Historia', icon: '🏛️' },
  { id: 'science', name: 'Ciencia', icon: '🔬' },
  { id: 'geography', name: 'Geografía', icon: '🌍' },
  { id: 'general', name: 'General', icon: '📚' },
];