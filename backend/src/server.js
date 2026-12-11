require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;
const connectDB = require("./config/db");
const tasksRoutes = require("./routes/tasks.routes");
const authRoutes = require("./routes/auth.routes");
const tagRoutes = require("./routes/tags.routes");
const invitacionRoutes = require("./routes/invitacion.routes");
const multer = require("multer");

app.set("trust proxy", 1);

const requestCounts = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 20;

const rateLimiter = (req, res, next) => {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = forwarded ? forwarded.split(",")[0].trim() : (req.ip || req.connection.remoteAddress);
  const now = Date.now();
  const record = requestCounts.get(ip);

  if (!record || now - record.startTime > WINDOW_MS) {
    requestCounts.set(ip, { count: 1, startTime: now });
    return next();
  }

  if (record.count >= MAX_REQUESTS) {
    return res.status(429).json({
      error: "Demasiadas peticiones. Limite excedido, intentalo en un minuto.",
    });
  }

  record.count++;
  next();
};

fs.mkdirSync("uploads", { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

const allowedOrigins = [
  "https://task-manager-app-fronted.onrender.com",
  "http://localhost:8100",
  "http://localhost:4200",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origen no permitido por CORS"));
      }
    },
  })
);

app.use(express.json());
app.use("/uploads", express.static("uploads"));
connectDB();

app.use("/api", rateLimiter, tasksRoutes);
app.use("/auth", rateLimiter, authRoutes);
app.use("/api", rateLimiter, tagRoutes);
app.use("/api", rateLimiter, invitacionRoutes);

app.get("/", (req, res) => {
  res.send("¡Servidor ha fucnionado!");
});

app.post("/upload", upload.single("image"), (req, res) => {
  res.json({
    image: req.file.filename,
  });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});