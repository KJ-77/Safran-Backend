import mongoose from "mongoose";
const Schema = mongoose.Schema;

const GalleryItemSchema = new Schema({
  image: {
    type: String,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
});

const InspirationSchema = new Schema(
  {
    page_title: {
      type: String,
      required: true,
    },
    page_description: {
      type: String,
      required: true,
    },
    gallery: {
      type: [GalleryItemSchema],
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

const Inspiration = mongoose.model("Inspiration", InspirationSchema);
export default Inspiration;
