import mongoose from "mongoose";
const Schema = mongoose.Schema;

// Define the schema for the content items in the about_us array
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

const AboutUsSchema = new Schema(
  {
    about_us: {
      type: [ContentItemSchema],
      default: [],
      required: true,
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

const AboutUs = mongoose.model("AboutUs", AboutUsSchema);
export default AboutUs;
