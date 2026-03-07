const jwt = require('jsonwebtoken');
const EmsUser = require('../models/EmsUser');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.EMS_JWT_SECRET, { expiresIn: process.env.EMS_JWT_EXPIRES_IN });

const setCookie = (res, token) => {
  res.cookie('ems_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// POST /api/ems/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, organizationName } = req.body;
    if (!name || !email || !password || !organizationName) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    const existing = await EmsUser.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered in EMS.' });

    const userData = { name, email, password, organizationName };
    if (req.file) {
      userData.logo = `/uploads/${req.file.filename}`;
    }

    const user = await EmsUser.create(userData);
    const token = generateToken(user._id);
    setCookie(res, token);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required.' });

    const user = await EmsUser.findOne({ email }).select('+password');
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

// POST /api/ems/auth/logout
exports.logout = (req, res) => {
  res.cookie('ems_token', '', { httpOnly: true, expires: new Date(0) });
  res.json({ success: true, message: 'Logged out from EMS.' });
};

// GET /api/ems/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// PUT /api/ems/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, organizationName } = req.body;
    const updateData = { name, organizationName };
    if (req.file) {
      updateData.logo = `/uploads/${req.file.filename}`;
    }
    const user = await EmsUser.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
