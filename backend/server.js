const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("./models/User");
const Team = require("./models/team");
const TeamMessage = require("./models/teamMessage");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const userRoutes = require("./routes/userRoutes");
const teamRoutes = require("./routes/teamRoutes");




// Load environment variables
dotenv.config();

const { protect, authorize } = require("./middleware/authMiddleware");
const Event = require("./models/event");
const eventRoutes = require("./routes/eventRoutes");
const Registration = require("./models/registration");
const registrationRoutes = require("./routes/registrationRoutes");



// Create express app
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Middleware
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes)
app.use("/api/events", eventRoutes);

app.use("/api/registrations", registrationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/password-resets", passwordResetRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teams", teamRoutes);


app.get("/api/protected", protect, (req, res) => {
  res.json({
    message: "You accessed a protected route",
    user: req.user,
  });
});

// DEBUG middleware (NOW in the right place)
//= port 5000 in use so used this to realize that i needed to switch to 5001
app.use((req, res, next) => {
  console.log("INCOMING:", req.method, req.url);
  next();
});


// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Admin-only route
app.get(
  "/api/admin-only",
  protect,
  authorize("admin"),
  (req, res) => {
    res.json({ message: "Welcome Admin" });
  }
);

// Organizer-only route
app.get(
  "/api/organizer-only",
  protect,
  authorize("organizer"),
  (req, res) => {
    res.json({ message: "Welcome Organizer" });
  }
);

// Participant-only route
app.get(
  "/api/participant-only",
  protect,
  authorize("participant"),
  (req, res) => {
    res.json({ message: "Welcome Participant" });
  }
);

const teamPresence = new Map();

io.use(async (socket, next) => {
  const token = socket.handshake?.auth?.token;
  if (!token) {
    return next(new Error("Unauthorized"));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select(
      "role email firstName lastName isActive"
    );
    if (!user || !user.isActive) {
      return next(new Error("Unauthorized"));
    }
    socket.user = {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      role: user.role,
    };
    next();
  } catch (error) {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  socket.on("team:join", async ({ teamId }) => {
    if (!teamId) {
      return;
    }
    const team = await Team.findById(teamId).select("members status");
    if (!team || team.status !== "complete") {
      return;
    }
    const isMember = team.members.some(
      (member) => String(member.user) === String(socket.user.id)
    );
    if (!isMember) {
      return;
    }
    socket.join(teamId);
    const current = teamPresence.get(teamId) || new Map();
    current.set(socket.id, {
      id: socket.user.id,
      name: `${socket.user.firstName} ${socket.user.lastName}`.trim() || socket.user.email,
    });
    teamPresence.set(teamId, current);
    io.to(teamId).emit("team:presence", Array.from(current.values()));
  });

  socket.on("team:typing", ({ teamId, isTyping }) => {
    if (!teamId) {
      return;
    }
    socket.to(teamId).emit("team:typing", {
      userId: socket.user.id,
      name: `${socket.user.firstName} ${socket.user.lastName}`.trim() || socket.user.email,
      isTyping: Boolean(isTyping),
    });
  });

  socket.on("team:message", async ({ teamId, content, attachment }) => {
    if (!teamId || (!content && !attachment?.url)) {
      return;
    }
    const team = await Team.findById(teamId).select("members status");
    if (!team || team.status !== "complete") {
      return;
    }
    const isMember = team.members.some(
      (member) => String(member.user) === String(socket.user.id)
    );
    if (!isMember) {
      return;
    }
    const message = await TeamMessage.create({
      team: teamId,
      sender: socket.user.id,
      content: content || "",
      attachment: attachment || undefined,
    });
    io.to(teamId).emit("team:message", {
      _id: message._id,
      team: teamId,
      sender: {
        _id: socket.user.id,
        firstName: socket.user.firstName,
        lastName: socket.user.lastName,
        email: socket.user.email,
      },
      content: message.content,
      attachment: message.attachment,
      createdAt: message.createdAt,
    });
  });

  socket.on("disconnect", () => {
    for (const [teamId, members] of teamPresence.entries()) {
      if (members.delete(socket.id)) {
        io.to(teamId).emit("team:presence", Array.from(members.values()));
        if (members.size === 0) {
          teamPresence.delete(teamId);
        }
      }
    }
  });
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");

    const ensureAdmin = async () => {
      const adminEmail = process.env.ADMIN_EMAIL;
      const adminPassword = process.env.ADMIN_PASSWORD;

      if (!adminEmail || !adminPassword) {
        console.warn("ADMIN_EMAIL/ADMIN_PASSWORD not set; skipping admin bootstrap");
        return;
      }

      const existingAdmin = await User.findOne({ role: "admin" });
      if (existingAdmin) {
        return;
      }

      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await User.create({
        role: "admin",
        email: adminEmail,
        password: hashedPassword,
      });

      console.log("Admin account bootstrapped");
    };

    const PORT = process.env.PORT || 5001;
    ensureAdmin()
      .then(() => {
        server.listen(PORT, () => {
          console.log(`Server running on port ${PORT}`);
        });
      })
      .catch((err) => {
        console.error("Admin bootstrap error:", err);
        server.listen(PORT, () => {
          console.log(`Server running on port ${PORT}`);
        });
      });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
