import eventsService from '../services/events.service.js';

export class EventsController {
  async getEvents(req, res, next) {
    try {
      const events = await eventsService.getAllEvents();
      return res.status(200).json({
        status: 'success',
        payload: events,
      });
    } catch (error) {
      next(error);
    }
  }

  async createEvent(req, res, next) {
    try {
      const event = await eventsService.createEvent(req.user.id, req.body);
      return res.status(201).json({
        status: 'success',
        payload: event,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const event = await eventsService.updateEvent(
        req.user,
        req.params.id,
        req.body
      );
      return res.status(200).json({
        status: 'success',
        payload: event,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      await eventsService.deleteEvent(req.user, req.params.id);
      return res.status(200).json({
        status: 'success',
        message: 'Evento eliminado',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const eventsController = new EventsController();
export default eventsController;
