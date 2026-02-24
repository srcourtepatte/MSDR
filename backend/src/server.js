const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const cheerio = require('cheerio');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const MONGODB_URI = "mongodb+srv://msdroot:Sunshine1@cluster0.goujp3v.mongodb.net/?appName=Cluster0";
const PORT = process.env.PORT || 4000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

mongoose
  .connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  })
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

// --- User schema ---
const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

// userSchema.index({ email: 1 });

const User = mongoose.model('User', userSchema);

// --- ChatRoom schema ---
const chatRoomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    memberIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

chatRoomSchema.index({ name: 1 });
chatRoomSchema.index({ memberIds: 1 });

const ChatRoom = mongoose.model('ChatRoom', chatRoomSchema);

// --- Message schema (roomId/senderId can match ChatRoom._id and User._id) ---
const messageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: String,
      required: true,
    },
    senderName: {
      type: String,
      required: false,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ roomId: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- Link preview (fetch OG metadata from destination URL) ---
const URL_REGEX = /^https?:\/\//i;
const PREVIEW_TIMEOUT_MS = 8000;
const PREVIEW_MAX_HTML = 512 * 1024;

app.get('/api/preview', async (req, res) => {
  try {
    const rawUrl = req.query.url;
    if (!rawUrl || typeof rawUrl !== 'string') {
      return res.status(400).json({ error: 'url query is required' });
    }
    const url = rawUrl.trim();
    if (!URL_REGEX.test(url)) {
      return res.status(400).json({ error: 'url must be http or https' });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PREVIEW_TIMEOUT_MS);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'MSDR-LinkPreview/1.0' },
      redirect: 'follow',
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({ error: 'Failed to fetch URL' });
    }
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html')) {
      return res.status(400).json({ error: 'URL is not an HTML page' });
    }

    const html = await response.text();
    if (html.length > PREVIEW_MAX_HTML) {
      return res.status(400).json({ error: 'Page too large to preview' });
    }

    const $ = cheerio.load(html);
    const getMeta = (property) => {
      const el = $(`meta[property="${property}"]`).first();
      return el.attr('content') || null;
    };
    const getMetaName = (name) => {
      const el = $(`meta[name="${name}"]`).first();
      return el.attr('content') || null;
    };

    const title =
      getMeta('og:title') ||
      getMeta('twitter:title') ||
      $('title').first().text().trim() ||
      null;
    const description =
      getMeta('og:description') ||
      getMeta('twitter:description') ||
      getMetaName('description') ||
      null;
    let image =
      getMeta('og:image') ||
      getMeta('twitter:image') ||
      null;
    if (image && image.startsWith('/')) {
      try {
        const base = new URL(url);
        image = base.origin + image;
      } catch (_) {
        image = null;
      }
    }

    res.json({ url, title, description, image });
  } catch (err) {
    if (err.name === 'AbortError') {
      return res.status(504).json({ error: 'Preview request timed out' });
    }
    console.error('Preview error:', err.message);
    res.status(502).json({ error: 'Failed to load preview' });
  }
});

// --- Users ---
app.get('/api/users', async (req, res) => {
  try {
    const { limit = 50, skip = 0 } = req.query;
    const users = await User.find()
      .sort({ createdAt: -1 })
      .skip(Number(skip) || 0)
      .limit(Math.min(Number(limit) || 50, 200));
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { displayName, email, password, avatarUrl, metadata } = req.body || {};
    if (!displayName || !displayName.trim()) {
      return res.status(400).json({ error: 'displayName is required' });
    }
    if (!email || !String(email).trim()) {
      return res.status(400).json({ error: 'email is required' });
    }
    if (!password || !String(password)) {
      return res.status(400).json({ error: 'password is required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    console.log(normalizedEmail);
    const existing = await User.findOne({ email: normalizedEmail });
    console.log("Existing user: ", existing);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    // const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      displayName: displayName.trim(),
      email: normalizedEmail,
      // password: hashedPassword,
      password: password,
      avatarUrl: avatarUrl != null && avatarUrl !== '' ? avatarUrl : '',
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
    });
    const safe = user.toObject();
    delete safe.password;
    res.status(201).json(safe);
  } catch (err) {
    console.log(err);
    if (err.code === 11000) {
      console.log("In this catch.")
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Login (existing users only: email + password)
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !String(email).trim()) {
      return res.status(400).json({ error: 'email is required' });
    }
    if (!password || !String(password)) {
      return res.status(400).json({ error: 'password is required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const match = user.password === password;
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const safe = user.toObject();
    delete safe.password;
    res.json(safe);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to login' });
  }
});

app.get('/api/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// --- Chat rooms ---
app.get('/api/rooms', async (req, res) => {
  try {
    const { limit = 50, skip = 0 } = req.query;
    const rooms = await ChatRoom.find()
      .sort({ updatedAt: -1 })
      .skip(Number(skip) || 0)
      .limit(Math.min(Number(limit) || 50, 200))
      .populate('createdBy', 'displayName avatarUrl')
      .populate('memberIds', 'displayName avatarUrl');
    res.json(rooms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

app.post('/api/rooms', async (req, res) => {
  try {
    const { name, description, memberIds, createdBy, metadata } = req.body || {};
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }
    const room = await ChatRoom.create({
      name,
      description: description ?? '',
      memberIds: Array.isArray(memberIds) ? memberIds : [],
      createdBy: createdBy || undefined,
      metadata: metadata ?? {},
    });
    const populated = await ChatRoom.findById(room._id)
      .populate('createdBy', 'displayName avatarUrl')
      .populate('memberIds', 'displayName avatarUrl');
    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

app.get('/api/rooms/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({ error: 'Invalid room id' });
    }
    const room = await ChatRoom.findById(roomId)
      .populate('createdBy', 'displayName avatarUrl')
      .populate('memberIds', 'displayName avatarUrl');
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

app.get('/api/rooms/:roomId/messages', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit = 50, before } = req.query;

    const query = { roomId };

    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 200));

    res.json(messages.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const { roomId, senderId, senderName, content, metadata } = req.body || {};

    if (!roomId || !senderId || !content) {
      return res.status(400).json({
        error: 'roomId, senderId, and content are required',
      });
    }

    const message = await Message.create({
      roomId,
      senderId,
      senderName,
      content,
      metadata,
    });

    res.status(201).json(message);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create message' });
  }
});

app.delete('/api/rooms/:roomId/messages', async (req, res) => {
  try {
    const { roomId } = req.params;

    const result = await Message.deleteMany({ roomId });

    res.json({ deletedCount: result.deletedCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete messages' });
  }
});

io.on('connection', (socket) => {
  console.log('Socket connected', socket.id);

  socket.on('joinRoom', ({ roomId }) => {
    if (!roomId) return;
    socket.join(roomId);
  });

  socket.on('leaveRoom', ({ roomId }) => {
    if (!roomId) return;
    socket.leave(roomId);
  });

  socket.on('sendMessage', async (payload) => {
    try {
      const { roomId, senderId, senderName, content, metadata } = payload || {};
      if (!roomId || !senderId || !content) return;

      const message = await Message.create({
        roomId,
        senderId,
        senderName,
        content,
        metadata,
      });

      io.to(roomId).emit('message:new', message);
    } catch (err) {
      console.error('sendMessage error', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Chat history server (HTTP + WebSocket) listening on port ${PORT}`);
});
