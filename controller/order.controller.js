import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { assertMailConfiguration, getSenderAddress, sendEmail } from '../transporter.js';
import { notifyCustomerOrderMilestone } from './customerOrderEmail.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_DELAY_MS = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const hashOtp = (otp) => createHash('sha256').update(otp).digest('hex');
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const maskEmail = (email) => {
  const [name, domain] = String(email || '').split('@');
  return name && domain ? `${name.slice(0, 1)}***@${domain}` : 'your registered email';
};

export function createOrderController({ Order, DeliveryAssignment, DeliveryBoy, Seller, refreshDeliveryMetrics, refreshSellerMetrics }) {
  async function sendDeliveryOtp(request, response) {
    try {
      const assignment = await DeliveryAssignment.findOne({
        _id: request.params.id,
        deliveryBoy: request.deliveryBoy._id,
        decision: 'accepted',
        status: 'out_for_delivery',
      });
      if (!assignment) return response.status(404).json({ ok: false, message: 'Active delivery not found.' });

      const order = await Order.findById(assignment.order).select('+deliveryOtpHash +otpExpiresAt +deliveryOtpSentAt +deliveryOtpAttempts');
      if (!order) return response.status(404).json({ ok: false, message: 'Order not found.' });
      if (order.trackingStatus !== 'out_for_delivery') return response.status(409).json({ ok: false, message: 'OTP is available only while the order is out for delivery.' });
      if (order.deliveryOtpSentAt) {
        const remainingMs = order.deliveryOtpSentAt.getTime() + OTP_RESEND_DELAY_MS - Date.now();
        if (remainingMs > 0) {
          const retryAfterSeconds = Math.ceil(Math.min(OTP_RESEND_DELAY_MS, remainingMs) / 1000);
          return response.status(429).json({
            ok: false,
            code: 'OTP_COOLDOWN',
            retryAfterSeconds,
            message: `An OTP was already sent. Enter it below, or resend in ${retryAfterSeconds} seconds.`,
          });
        }
      }

      assertMailConfiguration();
      const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
      const expiresAt = new Date(Date.now() + OTP_TTL_MS);
      order.deliveryOtpHash = hashOtp(otp);
      order.otpExpiresAt = expiresAt;
      order.deliveryOtpSentAt = new Date();
      order.deliveryOtpAttempts = 0;
      await order.save();

      try {
        const orderNumber = order._id.toString().slice(-8).toUpperCase();
        const deliveryInfo = await sendEmail({
          from: { name: 'Shine Jewelry', address: getSenderAddress() },
          to: order.customer.email,
          subject: `Your Shine delivery OTP for order #${orderNumber}`,
          html: `<div style="font-family:Arial,sans-serif;color:#302b25"><h2>Confirm your Shine delivery</h2><p>Hello ${escapeHtml(`${order.customer.firstName} ${order.customer.lastName}`.trim())},</p><p>Share this one-time password with your delivery partner to confirm receipt of order <strong>#${orderNumber}</strong>.</p><p style="font-size:30px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. If you did not request it, please ignore this email.</p></div>`,
        });
        const recipient = String(order.customer.email || '').trim().toLowerCase();
        const acceptedRecipients = (deliveryInfo.accepted || []).map((value) =>
          String(typeof value === 'string' ? value : value?.address || '').trim().toLowerCase(),
        );
        if (!recipient || !acceptedRecipients.includes(recipient)) {
          throw new Error('The email server did not accept the customer email address.');
        }
        console.info('Delivery OTP accepted by email provider.', {
          order: orderNumber,
          recipient: maskEmail(recipient),
          messageId: deliveryInfo.messageId,
        });
      } catch (error) {
        order.deliveryOtpHash = '';
        order.otpExpiresAt = null;
        order.deliveryOtpSentAt = null;
        await order.save();
        throw error;
      }

      return response.json({ ok: true, message: `Delivery OTP sent to ${maskEmail(order.customer.email)}. It expires in 10 minutes.` });
    } catch (error) {
      console.error('Delivery OTP email failed:', error.message);
      return response.status(500).json({ ok: false, message: error.message || 'Could not send the delivery OTP.' });
    }
  }

  async function verifyDeliveryOtp(request, response) {
    const otp = String(request.body?.otp || '').trim();
    if (!/^\d{6}$/.test(otp)) return response.status(400).json({ ok: false, message: 'Enter the 6-digit OTP.' });
    try {
      const assignment = await DeliveryAssignment.findOne({
        _id: request.params.id,
        deliveryBoy: request.deliveryBoy._id,
        decision: 'accepted',
        status: 'out_for_delivery',
      });
      if (!assignment) return response.status(404).json({ ok: false, message: 'Active delivery not found.' });

      const order = await Order.findById(assignment.order).select('+deliveryOtpHash +otpExpiresAt +deliveryOtpSentAt +deliveryOtpAttempts');
      if (!order) return response.status(404).json({ ok: false, message: 'Order not found.' });
      if (!order.deliveryOtpHash || !order.otpExpiresAt) return response.status(409).json({ ok: false, message: 'Send a delivery OTP first.' });
      if (order.otpExpiresAt.getTime() <= Date.now()) {
        order.deliveryOtpHash = '';
        order.otpExpiresAt = null;
        order.deliveryOtpAttempts = 0;
        await order.save();
        return response.status(410).json({ ok: false, message: 'OTP expired. Request a new one.' });
      }

      const submittedHash = Buffer.from(hashOtp(otp), 'hex');
      const savedHash = Buffer.from(order.deliveryOtpHash, 'hex');
      if (savedHash.length !== submittedHash.length || !timingSafeEqual(savedHash, submittedHash)) {
        order.deliveryOtpAttempts = (order.deliveryOtpAttempts || 0) + 1;
        if (order.deliveryOtpAttempts >= MAX_OTP_ATTEMPTS) {
          order.deliveryOtpHash = '';
          order.otpExpiresAt = null;
          order.deliveryOtpAttempts = 0;
          await order.save();
          return response.status(429).json({ ok: false, message: 'Too many incorrect attempts. Request a new OTP.' });
        }
        await order.save();
        return response.status(400).json({ ok: false, message: `Incorrect OTP. ${MAX_OTP_ATTEMPTS - order.deliveryOtpAttempts} attempts left.` });
      }

      const deliveredAt = new Date();
      assignment.status = 'delivered';
      assignment.deliveredAt = deliveredAt;
      order.status = 'fulfilled';
      order.trackingStatus = 'delivered';
      order.deliveredAt = deliveredAt;
      order.deliveryOtpHash = '';
      order.otpExpiresAt = null;
      order.deliveryOtpSentAt = null;
      order.deliveryOtpAttempts = 0;
      order.statusHistory.push({ status: 'fulfilled', note: 'Delivery confirmed with customer OTP.' });
      order.trackingEvents.push({ status: 'delivered', note: 'Delivery confirmed with a one-time password.', occurredAt: deliveredAt });

      await Promise.all([
        assignment.save(),
        order.save(),
        DeliveryBoy.findByIdAndUpdate(assignment.deliveryBoy, {
          $pull: { assignedOrders: order._id },
          $set: { operationalStatus: 'available' },
          $push: { deliveryHistory: { order: order._id, status: 'delivered' } },
        }),
        ...(order.seller ? [Seller.updateOne(
          { _id: order.seller, 'orderHistory.order': order._id },
          {
            $set: { 'orderHistory.$.status': 'fulfilled' },
            $push: { 'orderHistory.$.statusHistory': { status: 'fulfilled', note: 'Delivery confirmed with customer OTP.' } },
            $inc: { 'paymentSummary.pendingAmount': -order.total, 'paymentSummary.paidAmount': order.total },
          },
        )] : []),
      ]);

      await notifyCustomerOrderMilestone(order, 'delivered');

      if (refreshDeliveryMetrics) await refreshDeliveryMetrics(assignment.deliveryBoy);
      if (order.seller && refreshSellerMetrics) await refreshSellerMetrics(order.seller);
      return response.json({ ok: true, message: 'OTP verified. Order marked as delivered.', status: 'Delivered' });
    } catch (error) {
      return response.status(500).json({ ok: false, message: error.message || 'Could not verify the delivery OTP.' });
    }
  }

  async function cancelDelivery(request, response) {
    try {
      const assignment = await DeliveryAssignment.findOne({
        _id: request.params.id,
        deliveryBoy: request.deliveryBoy._id,
        decision: 'accepted',
        status: 'out_for_delivery',
      });
      if (!assignment) return response.status(404).json({ ok: false, message: 'Active delivery not found.' });

      const order = await Order.findById(assignment.order);
      if (!order) return response.status(404).json({ ok: false, message: 'Order not found.' });
      if (order.trackingStatus !== 'out_for_delivery') return response.status(409).json({ ok: false, message: 'This order is no longer out for delivery.' });

      const cancelledAt = new Date();
      assignment.decision = 'cancelled';
      assignment.cancelledAt = cancelledAt;
      order.status = 'pending';
      order.trackingStatus = 'shipped';
      order.deliveryBoy = undefined;
      order.deliveryStatus = '';
      order.deliveryOtpHash = '';
      order.otpExpiresAt = null;
      order.deliveryOtpSentAt = null;
      order.deliveryOtpAttempts = 0;
      order.statusHistory.push({ status: 'pending', note: 'Delivery partner cancelled this delivery. The order is ready for reassignment.' });
      order.trackingEvents.push({ status: 'delivery_cancelled', note: 'The delivery partner could not complete this delivery. The order will be reassigned.', occurredAt: cancelledAt });

      await Promise.all([
        assignment.save(),
        order.save(),
        DeliveryBoy.findByIdAndUpdate(assignment.deliveryBoy, {
          $pull: { assignedOrders: order._id, payoutRecords: { order: order._id, status: 'pending' } },
          $set: { operationalStatus: 'available' },
          $push: { deliveryHistory: { order: order._id, status: 'cancelled' } },
        }),
        ...(order.seller ? [Seller.updateOne(
          { _id: order.seller, 'orderHistory.order': order._id },
          {
            $set: { 'orderHistory.$.status': 'pending' },
            $push: { 'orderHistory.$.statusHistory': { status: 'pending', note: 'Delivery partner cancelled the delivery; order needs reassignment.' } },
          },
        )] : []),
      ]);

      if (refreshDeliveryMetrics) await refreshDeliveryMetrics(assignment.deliveryBoy);
      if (order.seller && refreshSellerMetrics) await refreshSellerMetrics(order.seller);
      return response.json({ ok: true, message: 'Delivery cancelled. The order is ready for reassignment.' });
    } catch (error) {
      return response.status(500).json({ ok: false, message: error.message || 'Could not cancel this delivery.' });
    }
  }

  return { sendDeliveryOtp, verifyDeliveryOtp, cancelDelivery };
}
