import { Schema, model } from 'mongoose';

export const EVENT_STATUSES = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  CANCELLED: 'cancelled',
  FINISHED: 'finished',
});

export const VALID_EVENT_STATUSES = Object.freeze(Object.values(EVENT_STATUSES));

const eventSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: VALID_EVENT_STATUSES,
      default: EVENT_STATUSES.DRAFT,
    },
    organizer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        // Expone 'id' (string) en lugar de '_id' y serializa 'organizer' como string.
        ret.id = ret._id.toString();
        delete ret._id;
        if (ret.organizer) {
          ret.organizer = ret.organizer.toString();
        }
        return ret;
      },
    },
  }
);

export const EventModel = model('Event', eventSchema);
export default EventModel;
