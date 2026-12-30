import nodemailer from 'nodemailer';
import config from '../config/index.js';

export async function sendConfirmation({ user, event, quantity, reservationCode }) {
  const { host, port, user: login, pass, from } = config.mail;
  if (!host || !from || !user) return;
  try {
    const transport = nodemailer.createTransport({
      host, port, secure: port === 465,
      auth: login ? { user: login, pass } : undefined,
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
    });
    await transport.sendMail({
      from, to: user.email,
      subject: 'Inscripción confirmada',
      text: [
        event.title, event.date.toISOString(), event.location,
        `Cantidad: ${quantity}`, `Código de reserva: ${reservationCode}`,
      ].join('\n'),
    });
  } catch {
    // Una falla SMTP no revierte una reserva ya confirmada.
    console.warn('No se pudo enviar la confirmación del ticket');
  }
}
