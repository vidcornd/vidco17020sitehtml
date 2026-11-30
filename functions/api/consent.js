// Cookie banner counter: how often the banner is shown and which choice visitors make.
// Nothing that identifies a visitor is stored (no IP, no ID, no cookie); each call adds 1 to a total.
//
// Uses the same optional LEADS Analytics Engine binding as demo.js. Without it the call is a no-op.
//   SELECT blob1 AS olay, blob2 AS yer, blob3 AS durum, SUM(_sample_interval) AS adet
//   FROM vidco17020_leads WHERE index1 = 'consent' AND timestamp > NOW() - INTERVAL '30' DAY
//   GROUP BY olay, yer, durum ORDER BY adet DESC
// olay: shown | accept | reject | save | form   yer: banner | prefs | form   durum: a1m0 = analitik açık, pazarlama kapalı

const EVENTS = ['shown', 'accept', 'reject', 'save', 'form'];
const PLACES = ['banner', 'prefs', 'form'];
const done = (status = 204) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  let d;
  try {
    d = JSON.parse((await request.text()).slice(0, 200));
  } catch {
    return done(400);
  }
  if (!d || !EVENTS.includes(d.e) || !PLACES.includes(d.w)) return done(400);
  const state = /^a[01]m[01]$/.test(d.s) ? d.s : '';
  try {
    if (env.LEADS) env.LEADS.writeDataPoint({ indexes: ['consent'], blobs: [d.e, d.w, state], doubles: [1] });
  } catch (err) {
    console.log('consent count', String(err));
  }
  return done();
}

export const onRequest = () => done(405);
