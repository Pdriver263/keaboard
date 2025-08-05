
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");


dotenv.config();


const app = express();
const PORT = process.env.PORT || 4001;
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://mern:gpGPSjUAqIaazWFi@cluster7.gynar.mongodb.net/sample_mflix?retryWrites=true&w=majority&appName=Cluster7";


const allowedOrigins = [
  'https://honor-ten.vercel.app',
  'https://honor-drivers-projects-26b58ed7.vercel.app',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 5000, 
  socketTimeoutMS: 45000, // 
  connectTimeoutMS: 30000, 
  maxPoolSize: 10, 
  minPoolSize: 2, 
  waitQueueTimeoutMS: 10000, 
  retryWrites: true,
  w: "majority"
});


mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB Connected Successfully');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB Connection Error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB Disconnected');
});


const authRoutes = require("./routes/authRoutes");
const customerRoutes = require("./routes/customerRoutes");
const dvboysRoutes = require("./routes/dvboys");
const billRoutes = require("./routes/billRoutes");


app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/dvboys", dvboysRoutes);
app.use("/api/bills", billRoutes);


app.get("/health", (req, res) => {
  const dbStatus = mongoose.connection.readyState;
  const dbStatusText = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  }[dbStatus] || 'unknown';

  res.status(200).json({
    status: "healthy",
    database: dbStatusText,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memoryUsage: process.memoryUsage()
  });
});


app.get("/keepalive", (req, res) => {
  console.log('Keeping server alive...');
  res.status(200).json({
    message: "Server is alive and warm",
    timestamp: new Date().toISOString()
  });
});


app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the MERN Stack Backend Server!",
    endpoints: {
      auth: "/api/auth",
      customers: "/api/customers",
      dvboys: "/api/dvboys",
      bills: "/api/bills",
      health: "/health",
      keepalive: "/keepalive"
    },
    documentation: "Add your API documentation link here"
  });
});


app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Internal Server Error",
    message: err.message || "Something went wrong!",
    timestamp: new Date().toISOString()
  });
});
let server;

mongoose.connection.once('open', () => {
  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });

 
  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      mongoose.connection.close(false, () => {
        console.log('MongoDB connection closed');
        process.exit(0);
      });
    });
  });
});


process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});
