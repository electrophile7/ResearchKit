const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PROMPTS = [
  { text: "The way to my heart is...", category: "personality" },
  { text: "A typical Sunday looks like...", category: "lifestyle" },
  { text: "I'm looking for someone who...", category: "intentions" },
  { text: "My love language is...", category: "relationship" },
  { text: "I get passionate about...", category: "interests" },
  { text: "My family would describe me as...", category: "family" },
  { text: "Something most people don't know about me...", category: "personality" },
  { text: "My biggest green flag is...", category: "personality" },
  { text: "I want someone who shares my belief in...", category: "values" },
  { text: "The relationship I most admire is...", category: "relationship" },
  { text: "My definition of a perfect date is...", category: "lifestyle" },
  { text: "In five years I see myself...", category: "goals" },
];

async function main() {
  console.log('Seeding prompts...');
  for (const p of PROMPTS) {
    await prisma.prompt.upsert({
      where: { id: p.text },
      create: p,
      update: {},
    }).catch(() => prisma.prompt.create({ data: p }));
  }
  console.log(`Seeded ${PROMPTS.length} prompts`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
