import mongoose from "mongoose";
const Schema = mongoose.Schema;

const CareerSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    slogan: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: "",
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

const Career = mongoose.model("Career", CareerSchema);
export default Career;
