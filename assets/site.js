/* Page scripts for Jorge Escudero's portfolio.
   1. The gateway simulation (#gateway, fourth panel): the documented behaviour of rate_limiter.py,
      run in the browser. A fixed window of 60 s starts with the first request (SET NX EX), every
      request counts (INCR), and over 10 the answer is 429 with the seconds left (TTL). With Redis
      "off" nothing is counted and every request passes, as the gateway does when Redis fails.
   2. The contact form: once the kit's checks pass, it opens an email with a subject and a body. */
(() => {
  const LIMIT = 10, WINDOW = 60;

  document.querySelectorAll('[data-sim]').forEach(sim => {
    const gw = sim.querySelector('.gw');
    const status = [...sim.querySelectorAll('[data-sim-status]')];
    const count = [...sim.querySelectorAll('[data-sim-count]')];
    const log = sim.querySelector('[data-sim-log]');
    const send = sim.querySelector('[data-sim-send]');
    const redisBtn = sim.querySelector('[data-sim-redis]');
    const reset = sim.querySelector('[data-sim-reset]');
    let n = 0, total = 0, started = 0, redisOn = true;

    const secondsLeft = () => WINDOW - Math.floor((Date.now() - started) / 1000);
    const draw = (code, text) => {
      status.forEach(s => { s.textContent = text; s.classList.toggle('status--stop', code === 429); });
      count.forEach(c => { c.textContent = redisOn ? `cuenta: ${n} / ${LIMIT}` : 'sin respuesta'; });
      gw.dataset.state = !redisOn ? 'down' : code === 429 ? 'limit' : 'ok';
    };

    send.addEventListener('click', () => {
      total += 1;
      if (!redisOn) {
        draw(200, '200 OK');
        log.textContent = `#${total} → 200 OK, sin límite: Redis no responde`;
        return;
      }
      if (!started || secondsLeft() <= 0) { n = 0; started = Date.now(); }
      n += 1;
      if (n > LIMIT) {
        const wait = Math.max(secondsLeft(), 1);
        draw(429, `429 · Retry-After: ${wait}`);
        log.textContent = `#${total} → 429, Retry-After: ${wait}`;
      } else {
        draw(200, '200 OK');
        log.textContent = `#${total} → 200 OK (${n} de ${LIMIT})`;
      }
    });

    redisBtn.addEventListener('click', () => {
      redisOn = !redisOn;
      redisBtn.setAttribute('aria-pressed', String(!redisOn));
      redisBtn.textContent = redisOn ? 'Apagar Redis' : 'Encender Redis';
      draw(0, '');
      log.textContent = redisOn ? 'Redis responde otra vez' : 'Redis apagado: el gateway no limita';
    });

    reset.addEventListener('click', () => {
      n = 0; total = 0; started = 0;
      draw(0, '');
      log.textContent = 'Ventana reiniciada';
    });
  });

  const form = document.querySelector('[data-contact-form]');
  if (form) {
    form.addEventListener('submit', e => {
      if (e.defaultPrevented || !form.checkValidity()) return;
      e.preventDefault();
      const v = name => (form.elements[name]?.value || '').trim();
      const subject = `Puesto backend junior${v('empresa') ? ' en ' + v('empresa') : ''}`;
      const body = [
        `Hola, Jorge:`,
        '',
        v('mensaje') || 'Te escribo por un puesto de desarrollador backend junior.',
        '',
        `${v('nombre')}${v('empresa') ? ', ' + v('empresa') : ''}`,
        v('correo'),
      ].join('\n');
      location.href = `mailto:jorgeescudero160@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const out = form.querySelector('[data-form-status]');
      if (out) out.textContent = 'Tu programa de correo debería abrir el mensaje. Si no se abre, escribe a jorgeescudero160@gmail.com.';
    });
  }
})();
