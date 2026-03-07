const jwt = require('jsonwebtoken');
const EmsUser = require('../ems/models/EmsUser');

const emsAuth = async (req, res, next) => {
  try {
    const token = req.cookies.ems_token || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. No EMS token.' });
    }

    const decoded = jwt.verify(token, process.env.EMS_JWT_SECRET);
    const user = await EmsUser.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'EMS user not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired EMS token.' });
  }
};

const emsRequireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `Access denied. Required role: ${roles.join(' or ')}` });
  }
  next();
};

module.exports = { emsAuth, emsRequireRole };
