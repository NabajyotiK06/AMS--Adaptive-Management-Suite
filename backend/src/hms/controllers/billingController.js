const HmsBilling = require('../models/HmsBilling');

exports.getBillings = async (req, res) => {
  try {
    const { paymentStatus } = req.query;
    const query = { createdBy: req.user._id };
    if (paymentStatus) query.paymentStatus = paymentStatus;
    const billings = await HmsBilling.find(query)
      .populate({ path: 'reservationId', populate: [{ path: 'guestId', select: 'name email' }, { path: 'roomId', select: 'roomNumber type' }] })
      .sort({ createdAt: -1 });
    res.json({ success: true, billings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getBilling = async (req, res) => {
  try {
    const billing = await HmsBilling.findOne({ _id: req.params.id, createdBy: req.user._id })
      .populate({ path: 'reservationId', populate: [{ path: 'guestId' }, { path: 'roomId' }] });
    if (!billing) return res.status(404).json({ success: false, message: 'Bill not found.' });
    res.json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createBilling = async (req, res) => {
  try {
    const { roomCharges, extraCharges = [], discount = 0, taxRate = 10 } = req.body;
    const extrasTotal = extraCharges.reduce((s, e) => s + (e.amount || 0), 0);
    const subTotal = roomCharges + extrasTotal - discount;
    const taxAmount = (subTotal * taxRate) / 100;
    const totalAmount = subTotal + taxAmount;

    const billing = await HmsBilling.create({
      ...req.body,
      subTotal,
      taxAmount,
      totalAmount,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateBilling = async (req, res) => {
  try {
    const billing = await HmsBilling.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body, { new: true }
    );
    if (!billing) return res.status(404).json({ success: false, message: 'Bill not found.' });
    res.json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
