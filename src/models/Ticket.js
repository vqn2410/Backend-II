import { Schema, model } from 'mongoose';
import { randomUUID } from 'node:crypto';

const ticketSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  quantity: { type: Number, min: 1, required: true, validate: Number.isSafeInteger },
  reservationCode: { type: String, required: true, unique: true, default: () => randomUUID() },
  status: { type: String, required: true, enum: ['confirmed', 'pending', 'cancelled'], default: 'confirmed' },
  cancelledAt: { type: Date, default: null },
  // Identificadores internos de plazas, sin datos de usuarios ni de eventos.
  slots: { type: [Number], required: true, validate(values) { return values.length === this.quantity; } },
}, { timestamps: true, versionKey: false });

const activeOnly = {
  unique: true,
  partialFilterExpression: { status: { $in: ['confirmed', 'pending'] } },
};
ticketSchema.index({ event: 1, user: 1 }, activeOnly);
ticketSchema.index({ event: 1, slots: 1 }, activeOnly);
ticketSchema.index({ user: 1, createdAt: -1 });

export default model('Ticket', ticketSchema);
