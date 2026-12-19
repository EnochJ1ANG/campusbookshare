import { PrismaClient } from "@prisma/client";
import { resetAndSeedDatabase } from "../src/lib/seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Resetting & seeding CampusBookShare database...");
  const { summary } = await resetAndSeedDatabase(prisma);
  console.log("Seed complete:", summary);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
