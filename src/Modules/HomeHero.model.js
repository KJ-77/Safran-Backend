import mongoose from "mongoose";
const Schema = mongoose.Schema;

const HomeHeroSchema = new Schema(
  {
    banner: {
      type: String,
      required: true,
    },
    logo: {
      type: String,
      required: true,
    },
    slogan: {
      type: String,
      required: true,
    },
    about_us: {
      title: {
        type: String,
        required: true,
      },
      description: {
        type: String,
        required: true,
      },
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

const HomeHero = mongoose.model("HomeHero", HomeHeroSchema);
export default HomeHero;
