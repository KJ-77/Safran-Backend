import mongoose from "mongoose";
const Schema = mongoose.Schema;

// Define the schema for the content items in about_us and why_us arrays
const ContentItemSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
});

const FeaturesSchema = new Schema(
  {
    about_us: {
      type: [ContentItemSchema],
      default: [],
    },
    why_us: {
      type: [ContentItemSchema],
      default: [],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Features = mongoose.model("Features", FeaturesSchema);
export default Features;
