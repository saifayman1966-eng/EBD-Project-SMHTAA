require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");
const perfumes = require("./data/perfumes");

async function seedPerfumes() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Set it in backend/.env first.");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const operations = perfumes.map((perfume) => ({
    updateOne: {
      filter: { name: perfume.name },
      update: { $set: perfume },
      upsert: true,
    },
  }));

  const result = await Product.bulkWrite(operations);
  console.log(
    `Catalog ready: ${result.upsertedCount} added, ${result.modifiedCount} updated, ${perfumes.length} total.`
  );
}

seedPerfumes()
  .catch((error) => {
    console.error("Could not seed perfume catalog:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
