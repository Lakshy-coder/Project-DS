type Json = Record<string, unknown>;

export function reflectedWrite(action: string, current: Json, payload: Json): boolean {
  if (action === 'reattempt') {
    const next = current.next_attempt;
    if (!next || typeof next !== 'object') return false;
    const scheduled = next as Json;
    return scheduled.date === payload.date && scheduled.slot === payload.slot;
  }
  if (action === 'address') {
    const address = current.address;
    if (!address || typeof address !== 'object') return false;
    const actual = address as Json;
    return actual.line1 === payload.line1
      && actual.landmark === payload.landmark
      && actual.city === payload.city
      && String(actual.pincode) === String(payload.pincode);
  }
  if (action === 'payment-mode') return String(current.payment_mode).toLowerCase() === 'prepaid';
  if (action === 'rto') return String(current.status).toLowerCase() === 'rto';
  if (action === 'opt-out') return current.opted_out === true;
  return false;
}