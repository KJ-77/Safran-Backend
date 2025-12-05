import mongoose from "mongoose";
import Product from "../Modules/Product.model.js";

console.log("🚀 Script started...");

const addPromotedFieldToProducts = async () => {
  try {
    console.log(
      "🚀 Starting migration: Adding promoted field to existing products..."
    );

    // Connect to MongoDB if not already connected
    if (mongoose.connection.readyState === 0) {
      const mongoUri =
        process.env.MONGODB_URI ||
        "mongodb+srv://fady:6KMkkAPDBCs7tSpS@cluster0.baxagpg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
      await mongoose.connect(mongoUri);
      console.log("📦 Connected to MongoDB");
    }

    // Count products without promoted field
    const productsWithoutPromoted = await Product.countDocuments({
      promoted: { $exists: false },
    });

    console.log(
      `📊 Found ${productsWithoutPromoted} products without promoted field`
    );

    if (productsWithoutPromoted === 0) {
      console.log(
        "✅ All products already have the promoted field. Migration not needed."
      );
      return;
    }

    // Add promoted: false to all products that don't have this field
    const result = await Product.updateMany(
      { promoted: { $exists: false } },
      { $set: { promoted: false } }
    );

    console.log(`✅ Migration completed successfully!`);
    console.log(
      `📝 Updated ${result.modifiedCount} products with promoted: false`
    );

    // Verify the migration
    const totalProducts = await Product.countDocuments();
    const promotedProducts = await Product.countDocuments({ promoted: true });
    const unpromotedProducts = await Product.countDocuments({
      promoted: false,
    });

    console.log("📊 Migration Summary:");
    console.log(`   Total products: ${totalProducts}`);
    console.log(`   Promoted products: ${promotedProducts}`);
    console.log(`   Unpromoted products: ${unpromotedProducts}`);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  }
};

// Run the migration if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  addPromotedFieldToProducts()
    .then(() => {
      console.log("🎉 Migration script completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Migration script failed:", error);
      process.exit(1);
    });
}

export default addPromotedFieldToProducts;
