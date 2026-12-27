import { Router } from 'express';

export default function createOrderRoutes({ controller, requireDeliveryBoy }) {
  const router = Router();

  router.post('/delivery/assignments/:id/otp', requireDeliveryBoy, controller.sendDeliveryOtp);
  router.post('/delivery/assignments/:id/verify-otp', requireDeliveryBoy, controller.verifyDeliveryOtp);
  router.patch('/delivery/assignments/:id/cancel', requireDeliveryBoy, controller.cancelDelivery);

  return router;
}
