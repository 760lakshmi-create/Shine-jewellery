import { assertMailConfiguration, getSenderAddress, sendEmail } from '../transporter.js';

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const milestoneCopy = {
  order_confirmed: {
    label: 'Order confirmed',
    subject: 'Your SHINE order is confirmed',
    message: 'Your order has been placed successfully. Our team is preparing your pieces with care.',
  },
  out_for_delivery: {
    label: 'Out for delivery',
    subject: 'Your SHINE order is out for delivery',
    message: 'Your order is on its way to you. We will share any delivery verification details separately if needed.',
  },
  delivered: {
    label: 'Delivered',
    subject: 'Your SHINE order has been delivered',
    message: 'Your order has been delivered. We hope you enjoy your SHINE piece.',
  },
};

export async function notifyCustomerOrderMilestone(order, milestone) {
  const copy = milestoneCopy[milestone];
  if (!copy || !order?.customer?.email) return;
  order.customerEmailNotifications = Array.isArray(order.customerEmailNotifications) ? order.customerEmailNotifications : [];
  if (order.customerEmailNotifications.includes(milestone)) return;

  try {
    assertMailConfiguration();
    const orderNumber = String(order._id).slice(-8).toUpperCase();
    const customerName = `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || 'there';
    const result = await sendEmail({
      from: { name: 'Shine Jewelry', address: getSenderAddress() },
      to: order.customer.email,
      subject: `${copy.subject} · #${orderNumber}`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#302b25;max-width:560px;margin:auto"><p style="font-size:12px;letter-spacing:4px;color:#987548">SHINE FINE JEWELRY</p><h1 style="font-family:Georgia,serif;font-weight:normal">${copy.label}</h1><p>Hello ${escapeHtml(customerName)},</p><p>${copy.message}</p><p style="padding:14px 18px;background:#f7f4ef;border-left:3px solid #987548"><strong>Order #${orderNumber}</strong></p><p style="font-size:12px;color:#81776d">This update is for your SHINE order placed with ${escapeHtml(order.customer.email)}.</p></div>`,
    });
    const recipient = String(order.customer.email).trim().toLowerCase();
    const accepted = (result.accepted || []).map(value => String(typeof value === 'string' ? value : value?.address || '').trim().toLowerCase());
    if (!accepted.includes(recipient)) throw new Error('The email provider did not accept the customer address.');
    order.customerEmailNotifications.addToSet
      ? order.customerEmailNotifications.addToSet(milestone)
      : order.customerEmailNotifications.push(milestone);
    await order.save();
    console.info('Customer order update email accepted.', { order: orderNumber, milestone, recipient });
  } catch (error) {
    console.error('Customer order update email failed.', { order: String(order._id), milestone, message: error.message });
  }
}
