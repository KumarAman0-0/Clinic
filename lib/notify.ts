/**
 * Notification adapter placeholder.
 *
 * MVP uses on-screen token confirmation + click-to-chat WhatsApp link.
 * For future automated SMS/WhatsApp reminders:
 * - In India, commercial SMS requires TRAI DLT registration (Principal Entity, Header, Template IDs).
 * - WhatsApp Business API requires approved utility message templates and patient opt-in.
 */

export interface BookingNotificationPayload {
  appointmentId: string;
  tokenNo: number;
  doctorName: string;
  patientName: string;
  phone: string;
  slotLabelIst: string;
  cancelUrl: string;
}

export async function sendBookingConfirmationStub(
  payload: BookingNotificationPayload
): Promise<{ sent: boolean; channel: "none" }> {
  // Intentionally a no-op in MVP; never log raw patient phone numbers or cancel URLs in production.
  void payload;
  return { sent: false, channel: "none" };
}
