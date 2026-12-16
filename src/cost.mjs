// cost.mjs — the cost case, from the buyer's OWN numbers. The page does not know what any buyer pays and gives no
// price of its own; it does the sum. Every input is something the buyer types, in their own currency.
//
//   inputs     seats, seatFee (per seat each month), cloudUnits (units of cloud work each month), cloudPrice (per unit),
//              seatShare and cloudShare (0 to 1: how much of each moves to their own hardware), hardware (paid once),
//              years (of use), hours (a month spent running it) and hourRate
//   annual(inputs) →
//     nowYear         what they pay in a year now
//     withYear        what they would pay with the share moved, the machines spread over their years, the hours counted
//     savingYear      the difference (negative when it costs more)
//     savingShare     that as a share of what they pay now
//     shareNeeded     the share of today's spend that has to move for the saving to reach zero (null with no spend)
//     paybackMonths   months of saved spend (before the machines' own cost) to repay the machines (null when it never does)
// Pure and total: a missing or odd number counts as zero, never as a surprise.
const num = (x) => Math.max(0, Number.isFinite(x) ? x : 0);
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };

export function annual(inp) {
  const seats = num(get(inp, 'seats')) * num(get(inp, 'seatFee')), cloud = num(get(inp, 'cloudUnits')) * num(get(inp, 'cloudPrice'));
  const moved = seats * Math.min(1, num(get(inp, 'seatShare'))) + cloud * Math.min(1, num(get(inp, 'cloudShare')));
  const hardware = num(get(inp, 'hardware')), run = num(get(inp, 'hours')) * num(get(inp, 'hourRate'));
  const fixed = run + hardware / (Math.max(1, num(get(inp, 'years'))) * 12), spend = seats + cloud;
  return {
    nowYear: Math.round(spend * 12), withYear: Math.round((spend - moved + fixed) * 12), savingYear: Math.round((moved - fixed) * 12),
    savingShare: spend > 0 ? (moved - fixed) / spend : 0,
    shareNeeded: spend > 0 ? fixed / spend : null,
    paybackMonths: hardware > 0 && moved - run > 0 ? hardware / (moved - run) : null,
  };
}

export default { annual };
