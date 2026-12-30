import Ticket from '../models/Ticket.js';

const relations = [
  { path: 'user', select: 'first_name last_name email role' },
  { path: 'event' },
];

export class TicketsDAO {
  findById(id) {
    return Ticket.findById(id).lean();
  }

  find(filter) {
    return Ticket.find(filter).sort({ createdAt: -1 }).populate(relations).lean();
  }

  findSlots(filter) {
    return Ticket.find(filter).select('slots user quantity').lean();
  }

  async create(data) {
    await Ticket.init();
    const ticket = await Ticket.create(data);
    return ticket.populate(relations);
  }

  update(filter, changes) {
    return Ticket.findOneAndUpdate(filter, changes, { new: true, runValidators: true })
      .populate(relations).lean();
  }
}

export default new TicketsDAO();
