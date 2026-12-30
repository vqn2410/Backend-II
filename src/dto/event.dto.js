export function eventDTO(event) {
  const { _id, title, description, category, date, location, capacity,
    price, status, organizer, createdAt, updatedAt } = event;
  return {
    id: String(_id), title, description, category, date, location, capacity,
    price, status, organizer: String(organizer._id ?? organizer), createdAt, updatedAt,
  };
}
