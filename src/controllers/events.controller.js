import eventsService from '../services/events.service.js';

export class EventsController {
  async getEvents(req, res, next) {
    try {
      const result = await eventsService.listEvents(req.query);
      return res.status(200).json({
        status: 'success',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getEventById(req, res, next) {
    try {
      const event = await eventsService.getEventById(req.params.id);
      return res.status(200).json({
        status: 'success',
        payload: event,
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

  async updateEventStatus(req, res, next) {
    try {
      const event = await eventsService.updateEventStatus(
        req.user,
        req.params.id,
        req.body?.status
      );
      return res.status(200).json({
        status: 'success',
        payload: event,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const eventsController = new EventsController();
export default eventsController;
