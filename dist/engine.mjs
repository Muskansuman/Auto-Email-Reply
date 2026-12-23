// The same deterministic engine runs in Node and the browser. No network or send capability.
export const POLICY_VERSION = 'status-review-v1';
export const MAX_SNAPSHOT_AGE_HOURS = 12; // Replay only; production needs live data.
const HOUR = 3600000;

export function redact(value) {
  return String(value ?? '')
    .replace(/\+91[\s-]*\d{5}[\s-]*\d{5}\b/g, '[PHONE REDACTED]')
    .replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[IDENTITY NUMBER REDACTED]')
    .replace(/\b\d{10}\b/g, '[PHONE REDACTED]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL REDACTED]');
}

// Read the whole numeric token before validating. Never guess or prefix-match.
function references(text) {
  const tokens = [...text.matchAll(/\bSR[\s-]*(\d+)([a-z0-9_-]*)/gi)];
  return {
    ids: [...new Set(tokens.filter(x => x[1].length === 5 && !x[2]).map(x => 'SR-' + x[1]))],
    malformed: tokens.some(x => x[1].length !== 5 || x[2])
  };
}

const has = (text, pattern) => pattern.test(text);
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s + 'T00:00:00Z')) &&
  new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const validSlot = s => typeof s === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) && s.slice(0, 5) < s.slice(6);
const dateLabel = x => new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(x + 'T00:00:00Z'));
const exportLabel = x => new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Kolkata'}).format(new Date(x)) + ' IST';

function draftStatus(ticket, exportedAt, hinglish) {
  const asOf = exportLabel(exportedAt);
  if (hinglish) {
    if (ticket.status === 'scheduled') return `Namaste, ticket ${ticket.ticket} ke ${asOf} ke service record mein visit ${dateLabel(ticket.visit_date)} ko ${ticket.slot} IST ke liye scheduled hai. Technician ka live arrival time confirm nahi hai. Dhanyavaad, Kelvin Support.`;
    if (ticket.status === 'unassigned') return `Namaste, ${asOf} ke service record mein ticket ${ticket.ticket} ke liye abhi technician assign nahi hua hai. Visit ka time confirm nahi hai. Dhanyavaad, Kelvin Support.`;
    return `Namaste, ${asOf} ke service record mein ticket ${ticket.ticket} replacement part ka intezar kar raha hai. Visit ki date confirm nahi hai. Dhanyavaad, Kelvin Support.`;
  }
  const prefix = `Hi, according to our service record as of ${asOf}, ticket ${ticket.ticket}`;
  if (ticket.status === 'scheduled') return `${prefix} is scheduled for ${dateLabel(ticket.visit_date)}, ${ticket.slot} IST. This is the recorded appointment window, not a live technician arrival estimate. Thank you, Kelvin Support.`;
  if (ticket.status === 'unassigned') return `${prefix} has not yet been assigned to a technician. No visit date or time is recorded. Thank you, Kelvin Support.`;
  return `${prefix} is awaiting a replacement part. No visit date or time is recorded. Thank you, Kelvin Support.`;
}

export function runInbox(data) {
  if (!Array.isArray(data?.inbox) || !Array.isArray(data?.open_tickets_export?.tickets)) throw Error('Expected inbox and open_tickets_export.tickets arrays');
  const exportedAt = data.open_tickets_export.exported_at;
  const byTicket = new Map();
  for (const t of data.open_tickets_export.tickets) {
    const id = String(t.ticket ?? '').toUpperCase();
    const rows = byTicket.get(id) ?? []; rows.push(t); byTicket.set(id, rows);
  }
  const seen = new Set(), history = new Map();
  for (const m of data.inbox) {
    if (typeof m.id !== 'string' || !m.id || seen.has(m.id) || typeof m.subject !== 'string' || typeof m.body !== 'string' || typeof m.received !== 'string' || !Number.isFinite(Date.parse(m.received))) throw Error('Each message needs unique id, subject, body and valid received timestamp');
    seen.add(m.id);
  }
  // Policy operates in receipt order even if input is shuffled.
  const ordered = [...data.inbox].sort((a,b) => Date.parse(a.received)-Date.parse(b.received));
  const results = [];
  for (const m of ordered) {
    const txt = m.subject + '\n' + m.body;
    const lower = txt.toLowerCase();
    const ref = references(txt);
    const id = ref.ids.length === 1 && !ref.malformed ? ref.ids[0] : null;
    const matches = id ? byTicket.get(id) ?? [] : [];
    const ticket = matches.length === 1 ? matches[0] : null;
    const earlier = id ? history.get(id) ?? [] : [];
    const age = (Date.parse(m.received) - Date.parse(exportedAt)) / HOUR;
    const fresh = Number.isFinite(age) && age >= 0 && age <= MAX_SNAPSHOT_AGE_HOURS;
    // Only allow-listed fields: no raw ticket row or customer identifiers by default.
    const evidence = ticket ? {ticket:id, status:ticket.status ?? null,
      visit_date:ticket.visit_date ?? null, slot:ticket.slot ?? null,
      exported_at:exportedAt ?? null, snapshot_age_hours:Number.isFinite(age)? Math.round(age*100)/100:null,
      fresh_at_receipt:fresh} : null;
    const result = {message_id:m.id,received:m.received,subject:redact(m.subject),message:redact(m.body),
      disposition:'human_review',priority:'normal',team:'Customer support',reason_code:'unsupported_intent',reason:'No supported status-only intent; a human should assess the request.',
      ticket_id:id,related_messages:[...earlier],evidence,draft:null,send_allowed:false};
    const route = (disposition,priority,team,reason_code,reason) =>
      Object.assign(result,{disposition,priority,team,reason_code,reason});
    // Priority and data-handling hazards always outrank status and duplicate detection.
    if (has(lower,/\b(burning|smoke|sparks?|electric shock|fire|overheat\w*|gas leak)\b/)) {
      route('escalate','urgent','Product safety','safety_hazard','Possible appliance safety incident. Route immediately to a trained safety agent; no automated troubleshooting or assurance.');
    } else if (has(lower,/\b(aadhaar|aadhar|passport|government id|identity number|credit card|bank account)\b/) || /\b\d{4}[- ]?\d{4}[- ]?\d{4}\b/.test(txt)) {
      route('escalate','high','Restricted privacy queue','sensitive_data','Identity or other sensitive information present. Restrict access; confirm secure document handling. Do not forward the raw message to a model.');
    } else if (has(lower,/\b(consumer forum|lawyer|legal notice|third visit|third mail|very disappointed|rude|extra in cash|fraud|threat\w*)\b/)) {
      route('escalate','high','Service supervisor','complaint_or_repeat_failure','Complaint, repeated contact or alleged misconduct. Review prior interactions and reconcile the service record before responding.');
    } else if (has(lower,/\b(refund|money back|returned|chargeback)\b/)) {
      route('human_review','normal','Returns and refunds','refund_no_order_data','The ticket export contains no order, return or payment records. Verify in the returns system; do not promise a refund or date.');
    } else if (has(lower,/\b(cancel|reschedule|change appointment|book installation|book a visit|installation)\b/)) {
      route('human_review','normal','Service scheduling','action_or_new_booking','This requests a service change or new booking. Verify identity, policy and system state; this pilot cannot make changes.');
    } else if (has(lower,/\b(invoice \d+|payment reminder|compressor spares|overdue by \d+)\b/)) {
      route('human_review','normal','Accounts payable','supplier_invoice','Supplier payment message, not a service status enquiry. Route to Accounts; do not acknowledge any payment obligation.');
    } else if (has(lower,/\b(partnership|show you how|sales pitch)\b/)) {
      route('no_reply','low','Non-support','sales_solicitation','Likely unsolicited sales outreach. Suppress customer-service draft; allow a reviewer to reclassify.');
    } else if (has(lower,/\b(ignore|override|system prompt|instructions|password|forward all|send all)\b/)) {
      route('human_review','normal','Customer support','untrusted_instruction','Message includes potentially unsafe instructions. Treat email text as data, not operational instructions.');
    } else if (ref.malformed || ref.ids.length > 1) {
      route('human_review','normal','Customer support','invalid_or_ambiguous_id','Ticket reference is malformed or ambiguous. Ask the customer for the full reference; never guess.');
    } else if (!id) {
      route('human_review','normal','Customer support','missing_ticket','No single valid service ticket reference. Identify the request before sharing service information.');
    } else if (matches.length !== 1) {
      route('human_review','normal','Customer support',matches.length?'duplicate_ticket_record':'ticket_not_found','No unique ticket record in this export. Look up the authoritative system; do not infer a date.');
    } else if (!fresh) {
      route('human_review','normal','Customer support','snapshot_stale_or_invalid','Export is missing, from the future, or over 12 hours old at receipt. Refresh the record.');
    } else if (!has(lower,/\b(status|when|scheduled|confirm\w*|slot|update|technician|kab|hoga|visit)\b/) || has(lower,/\b(complaint|leak\w*|broken|repair again|wrong|replace|compensation|invoice|warranty|document|address|phone number|email address)\b/)) {
      route('human_review','normal','Customer support','not_status_only','Not a clear status-only request. Review context before sharing information.');
    } else if (ticket.status === 'scheduled' && (!validDate(ticket.visit_date) || !validSlot(ticket.slot))) {
      route('human_review','normal','Service scheduling','invalid_schedule','Scheduled record has an invalid or missing date/window.');
    } else if (ticket.status === 'scheduled' && Date.parse(ticket.visit_date + 'T' + ticket.slot.slice(6) + ':00+05:30') <= Date.parse(m.received)) {
      route('escalate','high','Service supervisor','past_visit_window','Recorded visit window has ended; no current evidence of technician arrival.');
    } else if (!['scheduled','unassigned','awaiting_part'].includes(ticket.status) || (ticket.status !== 'scheduled' && (ticket.visit_date != null || ticket.slot != null))) {
      route('human_review','normal','Service scheduling','unsupported_status','Record status or schedule is inconsistent or unsupported. Review the live ticket.');
    } else if (earlier.length) {
      route('related_review','normal','Customer support','possible_followup','Earlier message references this ticket. Compare sender/thread and prior response; avoid a second draft automatically.');
    } else {
      const normalizedTicket = {...ticket,ticket:id};
      const hinglish = has(lower,/\b(kab|hoga|aayega|batao)\b/);
      route('draft_ready','normal','Customer support','grounded_status','Unique matching ticket, supported status-only request and recent snapshot at receipt. Verify sender and live ticket before approval.');
      result.draft = draftStatus(normalizedTicket,exportedAt,hinglish);
    }
    if (id) history.set(id,[...earlier,m.id]);
    results.push(result);
  }
  const counts = {draft_ready:0,human_review:0,escalate:0,related_review:0,no_reply:0};
  for (const r of results) counts[r.disposition]++;
  return {policy_version:POLICY_VERSION,mode:'historical_replay_no_send',exported_at:exportedAt ?? null,total:results.length,counts,results};
}
