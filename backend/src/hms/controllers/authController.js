const jwt = require('jsonwebtoken');
const HmsUser = require('../models/HmsUser');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.HMS_JWT_SECRET, { expiresIn: process.env.HMS_JWT_EXPIRES_IN });

const setCookie = (res, token) => {
  res.cookie('hms_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// POST /api/hms/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, hotelName } = req.body;
    if (!name || !email || !password || !hotelName) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    const existing = await HmsUser.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered in HMS.' });

    const userData = { name, email, password, hotelName };
    if (req.file) {
      userData.logo = `/uploads/${req.file.filename}`;
    }

    const user = await HmsUser.create(userData);
    const token = generateToken(user._id);
    setCookie(res, token);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/hms/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await HmsUser.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = generateToken(user._id);
    setCookie(res, token);
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/hms/auth/logout
exports.logout = (req, res) => {
  res.cookie('hms_token', '', { httpOnly: true, expires: new Date(0) });
  res.json({ success: true, message: 'Logged out from HMS.' });
};

// GET /api/hms/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// PUT /api/hms/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, hotelName } = req.body;
    const updateData = { name, hotelName };
    if (req.file) {
      updateData.logo = `/uploads/${req.file.filename}`;
    }
    const user = await HmsUser.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
