const HmsHousekeeping = require('../models/HmsHousekeeping');

exports.getTasks = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { createdBy: req.user._id };
    if (status) query.status = status;
    const tasks = await HmsHousekeeping.find(query)
      .populate('roomId', 'roomNumber type floor')
      .sort({ priority: 1, scheduledDate: 1 });
    res.json({ success: true, tasks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createTask = async (req, res) => {
  try {
    const task = await HmsHousekeeping.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (req.body.status === 'done') updateData.completedAt = new Date();
    const task = await HmsHousekeeping.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      updateData, { new: true }
    ).populate('roomId', 'roomNumber type floor');
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    await HmsHousekeeping.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    res.json({ success: true, message: 'Task deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
