import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import fs from "fs";
import https from "https";
import http from "http";

// Routes
import productCategoryRoute from "./src/Routes/ProductCategoryRoute.js";
import productRoute from "./src/Routes/ProductRoute.js";
import cartRoute from "./src/Routes/CartRoute.js";
import orderRoute from "./src/Routes/OrderRoute.js";
import authRouter from "./src/Routes/AuthRouter.js";
import adminRouter from "./src/Routes/AdminRouter.js";
import homeHeroRoute from "./src/Routes/HomeHeroRoute.js";
import featuresRoute from "./src/Routes/FeaturesRoute.js";
import aboutUsRoute from "./src/Routes/AboutUsRoute.js";
import homeRoutes from "./src/Routes/home.routes.js";
import careerRoute from "./src/Routes/CareerRoute.js";
import inspirationRoute from "./src/Routes/InspirationRoute.js";

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 5001;

// Middlewares
// app.use(
//   cors({
//     origin: "*",
//   })
// );
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://safranduliban.com",
      "https://dashboard.safranduliban.com",
      "https://www.safranduliban.com",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize());

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Static files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(
  "/uploads",
  (req, res, next) => {
    const maxAge = process.env.NODE_ENV === "production" ? 86400 : 3600;
    res.setHeader("Cache-Control", "public, max-age=" + maxAge);
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.join(__dirname, "uploads"))
);

// Request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Routes
app.get("/", (req, res) => {
  res.send("Safran API is running");
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/product-categories", productCategoryRoute);
app.use("/api/products", productRoute);
app.use("/api/cart", cartRoute);
app.use("/api/orders", orderRoute);
app.use("/api/home-hero", homeHeroRoute);
app.use("/api/features", featuresRoute);
app.use("/api/about-us", aboutUsRoute);
app.use("/api/home", homeRoutes);
app.use("/api/career", careerRoute);
app.use("/api/inspiration", inspirationRoute);

// Error handling
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: err.message,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Not Found",
  });
});

// MongoDB connection
mongoose
  .connect(
    "mongodb+srv://fady:6KMkkAPDBCs7tSpS@cluster0.baxagpg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
  )
  .then(() => {
    console.log("✅ Connected to MongoDB");
  })
  .catch((error) => {
    console.error("❌ Failed to connect to MongoDB:", error);
  });

// Start server: HTTP for development, HTTPS for production
if (process.env.NODE_ENV === "production") {
  const sslOptions = {
    key: fs.readFileSync("/etc/ssl/safranduliban/privkey.pem"),
    cert: fs.readFileSync("/etc/ssl/safranduliban/cert.pem"),
  };

  https.createServer(sslOptions, app).listen(port, () => {
    console.log(`✅ HTTPS Server running on https://safranduliban.com:${port}`);
  });
} else {
  http.createServer(app).listen(port, () => {
    console.log(`🌐 Dev HTTP server running on http://localhost:${port}`);
  });
}

export default app;
