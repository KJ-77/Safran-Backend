import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema(
  {
    // Order identification
    orderNumber: {
      type: String,
      unique: true,
    },

    // User reference
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Order items (snapshot from cart at time of order)
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productName: {
          type: String,
          required: true,
        },
        productImage: {
          data: String,
          contentType: String,
          filename: String,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        unitPrice: {
          type: Number,
          required: true,
        },
        totalPrice: {
          type: Number,
          required: true,
        },
      },
    ],

    // Order totals
    subtotal: {
      type: Number,
      required: true,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
    },

    // Delivery Information
    deliveryInfo: {
      // Contact details
      contactName: {
        type: String,
        required: true,
      },
      phoneNumber: {
        type: String,
        required: true,
      },

      // Address
      street: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
      },
      postalCode: {
        type: String,
      },
      country: {
        type: String,
        required: true,
      },

      // Delivery preferences
      specialInstructions: {
        type: String,
      },
      preferredDeliveryTime: {
        type: String,
      },
    },

    // Payment information
    paymentMethod: {
      type: String,
      enum: ["cash_on_delivery", "online_payment"],
      required: true,
    },

    // Order status - simplified to just three states
    orderStatus: {
      type: String,
      enum: ["pending", "delivered", "cancelled"],
      default: "pending",
    },

    // Timestamps
    orderDate: {
      type: Date,
      default: Date.now,
    },
    deliveredAt: {
      type: Date,
    },

    // Admin notes
    adminNotes: {
      type: String,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Generate order number before saving
OrderSchema.pre("save", async function (next) {
  try {
    console.log("Starting order number generation");
    if (this.isNew) {
      // Generate order number: ORD-YYYYMMDD-XXXXX
      const today = new Date();
      const dateStr = today.toISOString().slice(0, 10).replace(/-/g, "");
      console.log("Date string for order number:", dateStr);

      // Find the last order of today
      const lastOrder = await mongoose
        .model("Order")
        .findOne({
          orderNumber: new RegExp(`^ORD-${dateStr}-`),
        })
        .sort({ orderNumber: -1 });

      console.log("Last order found:", lastOrder?.orderNumber || "None");

      let sequence = 1;
      if (lastOrder) {
        const lastSequence = parseInt(lastOrder.orderNumber.split("-")[2]);
        sequence = lastSequence + 1;
        console.log("Next sequence number:", sequence);
      }

      this.orderNumber = `ORD-${dateStr}-${sequence
        .toString()
        .padStart(5, "0")}`;
      console.log("Generated order number:", this.orderNumber);
    }
    next();
  } catch (error) {
    console.error("Error generating order number:", error);
    next(error);
  }
});

// Indexes for better performance
OrderSchema.index({ user: 1, createdAt: -1 });
// OrderSchema.index({ orderNumber: 1 });
OrderSchema.index({ orderStatus: 1 });

const Order = mongoose.model("Order", OrderSchema);

export default Order;
