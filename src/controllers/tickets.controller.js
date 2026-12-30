import * as tickets from '../services/tickets.service.js';

export async function enroll(req, res, next) {
  try {
    const payload = await tickets.enroll(req.user.id, req.params.eid, req.body?.quantity);
    res.status(201).json({ status: 'success', payload });
  } catch (error) {
    next(error);
  }
}

export async function byEvent(req, res, next) {
  try {
    const payload = await tickets.eventTickets(req.user, req.params.eid);
    res.json({ status: 'success', payload });
  } catch (error) {
    next(error);
  }
}

export async function mine(req, res, next) {
  try {
    const payload = await tickets.myTickets(req.user.id);
    res.json({ status: 'success', payload });
  } catch (error) {
    next(error);
  }
}

export async function cancel(req, res, next) {
  try {
    const payload = await tickets.cancel(req.user, req.params.tid);
    res.json({ status: 'success', payload });
  } catch (error) {
    next(error);
  }
}
