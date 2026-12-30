export const EVENT_STATUSES = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  CANCELLED: 'cancelled',
  FINISHED: 'finished',
});

export const VALID_EVENT_STATUSES = Object.freeze(Object.values(EVENT_STATUSES));
