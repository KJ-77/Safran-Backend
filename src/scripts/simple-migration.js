import mongoose from "mongoose";

console.log("🚀 Simple migration script started...");

const mongoUri =
  "mongodb+srv://fady:6KMkkAPDBCs7tSpS@cluster0.baxagpg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

const runMigration = async () => {
  try {
    console.log("📦 Connecting to MongoDB...");
    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    // Get the Product collection directly
    const db = mongoose.connection.db;
    const products = db.collection("products");

    console.log("📊 Checking products without promoted field...");
    const count = await products.countDocuments({
      promoted: { $exists: false },
    });
    console.log(`Found ${count} products without promoted field`);

    if (count > 0) {
      console.log(
        "🔄 Adding promoted: false to all products without this field..."
      );
      const result = await products.updateMany(
        { promoted: { $exists: false } },
        { $set: { promoted: false } }
      );
      console.log(`✅ Updated ${result.modifiedCount} products`);
    } else {
      console.log("✅ All products already have promoted field");
    }

    // Verify
    const totalProducts = await products.countDocuments();
    const promotedProducts = await products.countDocuments({ promoted: true });
    const unpromotedProducts = await products.countDocuments({
      promoted: false,
    });

    console.log("📊 Final state:");
    console.log(`   Total products: ${totalProducts}`);
    console.log(`   Promoted: ${promotedProducts}`);
    console.log(`   Unpromoted: ${unpromotedProducts}`);

    await mongoose.disconnect();
    console.log("🎉 Migration completed successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
};

runMigration();
