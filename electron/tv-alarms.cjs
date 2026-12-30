const { alarmStages } = require('./lg-policy.cjs');
function createAlarms({ send, error, now = Date.now, later = setTimeout, stop = clearTimeout }) {
  const plans = new Map();
  function cancel(key) { const plan = plans.get(key); if (plan) for (const timer of plan.timers) stop(timer); plans.delete(key); }
  function schedule(key, target, data) {
    const stages = alarmStages(data, now()); const signature = JSON.stringify([target, data]);
    if (plans.get(key)?.signature === signature) return;
    cancel(key); const plan = { target, signature, timers: [] }; plans.set(key, plan);
    for (const stage of stages) {
      plan.timers.push(later(() => {
        if (plans.get(key) !== plan) return;
        if (now() - stage.at > 600000) { error('Pengingat TV terlewat karena PC berhenti/sleep. Periksa timer dan layar TV.'); return; }
        const current = () => plans.get(key) === plan;
        Promise.resolve().then(() => current() && send(target, { ...stage, block: stage.sec === 0 && data.block }, current)).catch(e => { if (current()) error(e.message); });
      }, Math.max(0, stage.at - now())));
    }
  }
  return { schedule, cancel, clear: () => { for (const key of plans.keys()) cancel(key); }, reconcile: targets => {
    for (const [key, plan] of plans) if (!targets.some(t => t.scope === plan.target.scope && t.id === plan.target.id && t.ip === plan.target.ip && t.protocol === plan.target.protocol)) cancel(key);
  } };
}
module.exports = { createAlarms };
