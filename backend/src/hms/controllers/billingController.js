const HmsBilling = require('../models/HmsBilling');
const HmsOrder = require('../models/HmsOrder');
const HmsReservation = require('../models/HmsReservation');
const HmsGuest = require('../models/HmsGuest');

const getOwnerId = (user) => user.ownerId || user._id;

exports.getBillings = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { paymentStatus, search } = req.query;
    const query = { createdBy: ownerId };
    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (search) {
      const guests = await HmsGuest.find({
        createdBy: ownerId,
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      const guestIds = guests.map(g => g._id);
      
      const reservations = await HmsReservation.find({
        createdBy: ownerId,
        guestId: { $in: guestIds }
      }).select('_id');
      const reservationIds = reservations.map(r => r._id);
      
      query.reservationId = { $in: reservationIds };
    }

    const billings = await HmsBilling.find(query)
      .populate({ 
        path: 'reservationId', 
        populate: [
          { path: 'guestId', select: 'name email phone' }, 
          { path: 'roomId', select: 'roomNumber type pricePerNight' }
        ] 
      })
      .sort({ createdAt: -1 });
    res.json({ success: true, billings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getBilling = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const billing = await HmsBilling.findOne({ _id: req.params.id, createdBy: ownerId })
      .populate({ path: 'reservationId', populate: [{ path: 'guestId' }, { path: 'roomId' }] });
    if (!billing) return res.status(404).json({ success: false, message: 'Bill not found.' });
    res.json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createBilling = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { reservationId, roomCharges, extraCharges = [], discount = 0, taxRate = 10, paymentStatus = 'pending', amountPaid = 0 } = req.body;
    
    // 1. Fetch delivered orders for this reservation
    const orders = await HmsOrder.find({ reservationId, status: 'delivered', createdBy: ownerId });
    const serviceCharges = orders.map(o => ({
      description: `Service Order #${o._id.toString().slice(-4)}`,
      amount: o.totalAmount
    }));

    // 2. Combine provided extraCharges with auto-fetched serviceCharges
    const combinedExtras = [...extraCharges, ...serviceCharges];
    const extrasTotal = combinedExtras.reduce((s, e) => s + (e.amount || 0), 0);
    
    // 3. Calculate totals
    const subTotal = (roomCharges || 0) + extrasTotal - discount;
    const taxAmount = (subTotal * taxRate) / 100;
    const totalAmount = subTotal + taxAmount;

    const billing = await HmsBilling.create({
      ...req.body,
      extraCharges: combinedExtras,
      subTotal,
      taxAmount,
      totalAmount,
      amountPaid: paymentStatus === 'paid' ? totalAmount : amountPaid,
      createdBy: ownerId,
    });

    // 4. Sync Reservation Status and Total Amount
    const reservationUpdate = { totalAmount: totalAmount };
    if (billing.paymentStatus === 'paid') {
      reservationUpdate.paymentStatus = 'paid';
    } else if (billing.paymentStatus === 'partial') {
      reservationUpdate.paymentStatus = 'partially_paid';
    }
    await HmsReservation.findByIdAndUpdate(reservationId, reservationUpdate);

    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.status(201).json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateBilling = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const currentBill = await HmsBilling.findOne({ _id: req.params.id, createdBy: ownerId });
    if (!currentBill) return res.status(404).json({ success: false, message: 'Bill not found.' });

    let updateData = { ...req.body };

    // Recalculate totals if charges/discount/tax vary (from an Edit)
    if (updateData.roomCharges !== undefined || updateData.discount !== undefined || updateData.taxRate !== undefined || updateData.extraCharges !== undefined) {
      const roomCharges = updateData.roomCharges !== undefined ? updateData.roomCharges : currentBill.roomCharges;
      const discount = updateData.discount !== undefined ? updateData.discount : currentBill.discount;
      const taxRate = updateData.taxRate !== undefined ? updateData.taxRate : currentBill.taxRate;
      
      // The frontend sends the complete updated extraCharges array
      const extraCharges = updateData.extraCharges !== undefined ? updateData.extraCharges : (currentBill.extraCharges || []);
      const extrasTotal = extraCharges.reduce((s, e) => s + (e.amount || 0), 0);
      
      const subTotal = (roomCharges || 0) + extrasTotal - discount;
      const taxAmount = (subTotal * taxRate) / 100;
      const totalAmount = subTotal + taxAmount;
      
      updateData.subTotal = subTotal;
      updateData.taxAmount = taxAmount;
      updateData.totalAmount = totalAmount;
    }

    // If marking as paid, ensure amountPaid matches total if not specified
    if (updateData.paymentStatus === 'paid' && updateData.amountPaid === undefined) {
      updateData.amountPaid = updateData.totalAmount !== undefined ? updateData.totalAmount : currentBill.totalAmount;
    }

    const billing = await HmsBilling.findByIdAndUpdate(req.params.id, updateData, { new: true });

    // Sync with Reservation paymentStatus and totalAmount
    const reservationUpdate = { totalAmount: billing.totalAmount };
    if (billing.paymentStatus === 'paid') {
      reservationUpdate.paymentStatus = 'paid';
    } else if (billing.paymentStatus === 'partial') {
      reservationUpdate.paymentStatus = 'partially_paid';
    } else if (billing.paymentStatus === 'pending') {
      reservationUpdate.paymentStatus = 'pending';
    }
    
    await HmsReservation.findByIdAndUpdate(billing.reservationId, reservationUpdate);

    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, billing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
