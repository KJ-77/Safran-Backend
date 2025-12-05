import mongoose from "mongoose";

const CartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    products: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        quantity: {
          type: Number,
          default: 1,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
        },
        image: {
          type: String,
          default: "",
        },
      },
    ],
    total: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Pre-save hook to calculate total
CartSchema.pre("save", function (next) {
  let total = 0;

  // Sum up product prices
  if (this.products && this.products.length > 0) {
    this.products.forEach((product) => {
      total += product.price * product.quantity;
    });
  }

  this.total = total;
  next();
});

const Cart = mongoose.model("Cart", CartSchema);

export default Cart;
